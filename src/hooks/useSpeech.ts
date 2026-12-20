import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AUDIO_MANIFEST,
  lookupAudioManifest,
  type AudioCodec,
  type AudioManifestEntry,
} from '../data/audioManifest'
import type { Lesson } from '../types'

// =====================================================================
// Motor de Voz e Áudio do SpeakQuest
// ---------------------------------------------------------------------
// Arquitetura por "providers": o app só conversa com as interfaces
// TTSProvider / STTProvider.
//
// TTS padrão: `staticAudioTTS` (áudios pré-gerados em `public/audio/`
// com manifesto de hashes, codec .opus/.mp3, prefetch LRU ~30,
// `playbackRate` + `preservesPitch = true`, watchdog por `durationMs`
// e fallback silencioso para `nativeTTS` / Web Speech Synthesis).
//
// STT padrão: `nativeSTT` (Web Speech Recognition, 100% gratuito, sem
// chaves no cliente). Para evoluir STT no futuro, usar BFF/proxy
// autenticado no servidor com rate limiting — NUNCA chaves no cliente.
// =====================================================================

export interface SpeakOptions {
  rate?: number // 1.0 normal | 0.7 lento (tartaruga) | 1.25 nativo rápido
  lang?: string
}

export interface RecognitionResult {
  /** Melhor transcrição. */
  transcript: string
  /** Alternativas (inclui a melhor) — útil para escolher a mais próxima da frase-alvo. */
  alternatives: string[]
  confidence: number
}

export interface ListenOptions {
  lang?: string
  onInterim?: (text: string) => void
}

export interface TTSProvider {
  readonly name: string
  isSupported(): boolean
  speak(text: string, opts?: SpeakOptions): Promise<void>
  cancel(): void
}

export interface StaticAudioTTSProvider extends TTSProvider {
  prefetch(texts: string[]): Promise<void>
  clearCache(): void
}

export interface STTProvider {
  readonly name: string
  isSupported(): boolean
  /** Começa a ouvir e resolve com o resultado final (ou rejeita com SpeechError). */
  listen(opts?: ListenOptions): Promise<RecognitionResult>
  /** Encerra a captura e entrega o que já foi reconhecido. */
  stop(): void
  /** Cancela sem resultado. */
  abort(): void
}

export type SpeechErrorCode =
  | 'not-supported'
  | 'not-allowed'
  | 'audio-capture'
  | 'no-speech'
  | 'network'
  | 'aborted'
  | 'unknown'

export class SpeechError extends Error {
  code: SpeechErrorCode
  constructor(code: SpeechErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
  }
}

export const SPEECH_ERROR_MESSAGES: Record<SpeechErrorCode, string> = {
  'not-supported': 'Seu navegador não suporta reconhecimento de voz. Você pode responder digitando.',
  'not-allowed': 'Permita o acesso ao microfone nas configurações do navegador ou responda digitando.',
  'audio-capture': 'Microfone indisponível ou em uso por outro aplicativo. Verifique ou responda digitando.',
  'no-speech': 'Não ouvi nada. Toque no microfone e fale novamente, ou responda digitando.',
  network: 'O reconhecimento de voz precisa de conexão com a internet. Você também pode responder digitando.',
  aborted: 'Gravação cancelada.',
  unknown: 'Algo deu errado com o microfone. Tente novamente ou responda digitando.',
}

// ---------------------------------------------------------------------
// Provider nativo: SpeechSynthesis (TTS) com fila, voiceschanged e watchdog
// ---------------------------------------------------------------------

const PREFERRED_VOICES = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Samantha', 'Microsoft Zira', 'Alex']
const VOICES_WAIT_TIMEOUT_MS = 700
const CANCEL_DEFER_MS = 45
const AUTOPLAY_START_WATCHDOG_MS = 950

let voicesReadyPromise: Promise<SpeechSynthesisVoice[]> | null = null

function waitForVoices(timeoutMs = VOICES_WAIT_TIMEOUT_MS): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([])
  }
  const synth = window.speechSynthesis
  const existing = synth.getVoices()
  if (existing.length > 0) return Promise.resolve(existing)
  if (voicesReadyPromise) return voicesReadyPromise

  voicesReadyPromise = new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      synth.removeEventListener?.('voiceschanged', onVoicesChanged)
      voicesReadyPromise = null
      resolve(synth.getVoices())
    }
    const onVoicesChanged = () => {
      if (synth.getVoices().length > 0) finish()
    }
    const timer = window.setTimeout(finish, timeoutMs)
    synth.addEventListener?.('voiceschanged', onVoicesChanged)
    synth.getVoices()
  })
  return voicesReadyPromise
}

function pickVoice(lang: string, voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const normalizedLang = lang.replace('_', '-').toLowerCase()
  const langVoices = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(normalizedLang))
  for (const name of PREFERRED_VOICES) {
    const v = langVoices.find((voice) => voice.name.includes(name))
    if (v) return v
  }
  return langVoices[0] ?? voices.find((v) => v.lang.toLowerCase().startsWith('en'))
}

function createNativeTTS(): TTSProvider {
  let requestSeq = 0
  let deferTimer: ReturnType<typeof setTimeout> | null = null
  let startWatchdog: ReturnType<typeof setTimeout> | null = null
  let maxWatchdog: ReturnType<typeof setTimeout> | null = null
  let activeSettle: (() => void) | null = null

  const clearTimers = () => {
    if (deferTimer !== null) {
      clearTimeout(deferTimer)
      deferTimer = null
    }
    if (startWatchdog !== null) {
      clearTimeout(startWatchdog)
      startWatchdog = null
    }
    if (maxWatchdog !== null) {
      clearTimeout(maxWatchdog)
      maxWatchdog = null
    }
  }

  const settleCurrent = () => {
    clearTimers()
    const settle = activeSettle
    activeSettle = null
    settle?.()
  }

  return {
    name: 'web-speech-synthesis',
    isSupported: () => typeof window !== 'undefined' && 'speechSynthesis' in window,
    speak(text, opts = {}) {
      return new Promise((resolve) => {
        if (!this.isSupported()) return resolve()

        const reqId = ++requestSeq
        settleCurrent()
        activeSettle = resolve

        const synth = window.speechSynthesis
        const lang = opts.lang ?? 'en-US'
        const rate = opts.rate ?? 1

        const finishIfCurrent = () => {
          if (reqId !== requestSeq) return
          settleCurrent()
        }

        void waitForVoices().then((voices) => {
          if (reqId !== requestSeq) return

          const startUtterance = () => {
            if (reqId !== requestSeq) return

            const utter = new SpeechSynthesisUtterance(text)
            utter.lang = lang
            utter.rate = rate
            utter.pitch = 1
            const voice = pickVoice(lang, voices.length > 0 ? voices : synth.getVoices())
            if (voice) utter.voice = voice

            let started = false
            utter.onstart = () => {
              if (reqId !== requestSeq) return
              started = true
              if (startWatchdog !== null) {
                clearTimeout(startWatchdog)
                startWatchdog = null
              }
            }
            utter.onend = finishIfCurrent
            utter.onerror = finishIfCurrent

            startWatchdog = setTimeout(() => {
              if (reqId !== requestSeq) return
              if (!started && !synth.speaking && !synth.pending) {
                finishIfCurrent()
              }
            }, AUTOPLAY_START_WATCHDOG_MS)

            const estimatedMaxMs = Math.max(
              4500,
              Math.min(25000, Math.ceil((text.length / Math.max(rate, 0.5)) * 180) + 3500),
            )
            maxWatchdog = setTimeout(() => {
              if (reqId !== requestSeq) return
              try {
                synth.cancel()
              } catch {
                /* ignore */
              }
              finishIfCurrent()
            }, estimatedMaxMs)

            try {
              synth.speak(utter)
            } catch {
              finishIfCurrent()
            }
          }

          if (synth.speaking || synth.pending) {
            try {
              synth.cancel()
            } catch {
              /* ignore */
            }
            deferTimer = setTimeout(() => {
              deferTimer = null
              startUtterance()
            }, CANCEL_DEFER_MS)
          } else {
            startUtterance()
          }
        })
      })
    },
    cancel() {
      ++requestSeq
      settleCurrent()
      if (this.isSupported()) {
        try {
          window.speechSynthesis.cancel()
        } catch {
          /* ignore */
        }
      }
    },
  }
}

export const nativeTTS: TTSProvider = createNativeTTS()

// Pré-carrega a lista de vozes (Chrome/Android carrega de forma assíncrona)
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices()
}

// ---------------------------------------------------------------------
// Provider de Áudio Estático (public/audio/<unit>/<hash>.{opus,mp3})
// com prefetch LRU (~30), watchdog por durationMs e fallback para nativeTTS
// ---------------------------------------------------------------------

export interface AudioElementLike {
  src: string
  currentTime: number
  playbackRate: number
  preservesPitch?: boolean
  mozPreservesPitch?: boolean
  webkitPreservesPitch?: boolean
  onended: (() => void) | null
  onerror: (() => void) | null
  canPlayType(type: string): string
  play(): Promise<void> | void
  pause(): void
}

export interface StaticAudioTTSOptions {
  manifest?: Record<string, AudioManifestEntry>
  baseUrl?: string
  fallback?: TTSProvider
  maxCacheEntries?: number
  /** Dependências opcionais injetáveis para testes unitários. */
  fetchImpl?: typeof fetch
  createAudio?: () => AudioElementLike
  createObjectURL?: (blob: Blob) => string
  revokeObjectURL?: (url: string) => void
  preferredCodec?: AudioCodec
}

const DEFAULT_LRU_LIMIT = 30
const STATIC_WATCHDOG_BUFFER_MS = 2500

function defaultAudioBaseUrl(): string {
  const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : './'
  return `${base.endsWith('/') ? base : `${base}/`}audio/`
}

function setPreservesPitch(audio: AudioElementLike) {
  try {
    if ('preservesPitch' in audio) audio.preservesPitch = true
    if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = true
    if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true
  } catch {
    /* ignore */
  }
}

export function createStaticAudioTTS(options: StaticAudioTTSOptions = {}): StaticAudioTTSProvider {
  const manifest = options.manifest ?? AUDIO_MANIFEST
  const baseUrl = options.baseUrl ?? defaultAudioBaseUrl()
  const fallback = options.fallback ?? nativeTTS
  const maxCacheEntries = Math.max(1, options.maxCacheEntries ?? DEFAULT_LRU_LIMIT)
  const fetchImpl = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : undefined)
  const createAudioImpl =
    options.createAudio ??
    (typeof Audio !== 'undefined' ? () => new Audio() as unknown as AudioElementLike : undefined)
  const createObjUrl = options.createObjectURL ?? (typeof URL !== 'undefined' ? URL.createObjectURL.bind(URL) : undefined)
  const revokeObjUrl = options.revokeObjectURL ?? (typeof URL !== 'undefined' ? URL.revokeObjectURL.bind(URL) : undefined)

  // LRU em memória: Map preserva ordem de inserção (mais recente no fim)
  const objectUrlCache = new Map<string, string>()
  const inflightFetches = new Map<string, Promise<string | null>>()

  let sharedAudio: AudioElementLike | null = null
  let detectedCodec: AudioCodec | null = options.preferredCodec ?? null
  let requestSeq = 0
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null
  let activeSettle: (() => void) | null = null

  const getAudio = (): AudioElementLike | null => {
    if (!createAudioImpl) return null
    if (!sharedAudio) sharedAudio = createAudioImpl()
    return sharedAudio
  }

  const pickCodec = (entry: AudioManifestEntry): AudioCodec | null => {
    if (entry.codecs.length === 0) return null
    if (!detectedCodec) {
      const audio = getAudio()
      const supportsOpus = !!audio && (audio.canPlayType('audio/ogg; codecs=opus') !== '' || audio.canPlayType('audio/webm; codecs=opus') !== '')
      detectedCodec = supportsOpus ? 'opus' : 'mp3'
    }
    if (entry.codecs.includes(detectedCodec)) return detectedCodec
    return entry.codecs.includes('mp3') ? 'mp3' : entry.codecs[0]
  }

  const lruGet = (cacheKey: string): string | undefined => {
    const url = objectUrlCache.get(cacheKey)
    if (!url) return undefined
    // Move para o fim (mais recentemente usado)
    objectUrlCache.delete(cacheKey)
    objectUrlCache.set(cacheKey, url)
    return url
  }

  const lruSet = (cacheKey: string, url: string) => {
    if (objectUrlCache.has(cacheKey)) {
      objectUrlCache.delete(cacheKey)
    } else if (objectUrlCache.size >= maxCacheEntries) {
      const oldestKey = objectUrlCache.keys().next().value
      if (oldestKey !== undefined) {
        const evictedUrl = objectUrlCache.get(oldestKey)
        objectUrlCache.delete(oldestKey)
        if (evictedUrl) {
          try {
            revokeObjUrl?.(evictedUrl)
          } catch {
            /* ignore */
          }
        }
      }
    }
    objectUrlCache.set(cacheKey, url)
  }

  const fetchAudioUrl = async (entry: AudioManifestEntry): Promise<string | null> => {
    if (!fetchImpl || !createObjUrl) return null
    const codec = pickCodec(entry)
    if (!codec) return null
    const cacheKey = `${entry.path}.${codec}`
    const cached = lruGet(cacheKey)
    if (cached) return cached

    const pending = inflightFetches.get(cacheKey)
    if (pending) return pending

    const fullUrl = `${baseUrl}${cacheKey}`
    const promise = (async () => {
      try {
        const res = await fetchImpl(fullUrl)
        if (!res.ok) return null
        const blob = await res.blob()
        const objUrl = createObjUrl(blob)
        lruSet(cacheKey, objUrl)
        return objUrl
      } catch {
        return null
      } finally {
        inflightFetches.delete(cacheKey)
      }
    })()

    inflightFetches.set(cacheKey, promise)
    return promise
  }

  const clearWatchdog = () => {
    if (watchdogTimer !== null) {
      clearTimeout(watchdogTimer)
      watchdogTimer = null
    }
  }

  const stopAudio = () => {
    clearWatchdog()
    if (sharedAudio) {
      sharedAudio.onended = null
      sharedAudio.onerror = null
      try {
        sharedAudio.pause()
        sharedAudio.currentTime = 0
      } catch {
        /* ignore */
      }
    }
  }

  const settleCurrent = () => {
    stopAudio()
    const settle = activeSettle
    activeSettle = null
    settle?.()
  }

  const runFallbackIfCurrent = async (reqId: number, text: string, opts: SpeakOptions) => {
    if (reqId !== requestSeq) return
    await fallback.speak(text, opts)
  }

  return {
    name: 'static-audio-with-native-fallback',
    isSupported: () => !!createAudioImpl || fallback.isSupported(),

    async prefetch(texts: string[]) {
      const seen = new Set<string>()
      const entries: AudioManifestEntry[] = []
      for (const text of texts) {
        const entry = lookupAudioManifest(text, manifest)
        if (entry && !seen.has(entry.path)) {
          seen.add(entry.path)
          entries.push(entry)
        }
      }
      await Promise.all(entries.map((entry) => fetchAudioUrl(entry)))
    },

    clearCache() {
      for (const url of objectUrlCache.values()) {
        try {
          revokeObjUrl?.(url)
        } catch {
          /* ignore */
        }
      }
      objectUrlCache.clear()
      inflightFetches.clear()
    },

    async speak(text, opts = {}) {
      const reqId = ++requestSeq
      settleCurrent()
      fallback.cancel()

      const entry = lookupAudioManifest(text, manifest)
      const audio = getAudio()

      // Sem entrada no manifesto ou sem suporte a HTMLAudioElement -> fallback silencioso para nativeTTS
      if (!entry || !audio) {
        await runFallbackIfCurrent(reqId, text, opts)
        return
      }

      const blobUrl = await fetchAudioUrl(entry)
      if (reqId !== requestSeq) return
      if (!blobUrl) {
        await runFallbackIfCurrent(reqId, text, opts)
        return
      }

      const rate = Math.max(0.5, Math.min(2, opts.rate ?? 1))

      await new Promise<void>((resolve) => {
        if (reqId !== requestSeq) return resolve()
        activeSettle = resolve

        let settled = false
        const finish = (useFallback = false) => {
          if (settled) return
          settled = true
          if (reqId !== requestSeq) {
            resolve()
            return
          }
          clearWatchdog()
          audio.onended = null
          audio.onerror = null
          activeSettle = null

          if (useFallback) {
            void runFallbackIfCurrent(reqId, text, opts).finally(resolve)
          } else {
            resolve()
          }
        }

        audio.onended = () => finish(false)
        audio.onerror = () => finish(true)

        audio.src = blobUrl
        audio.currentTime = 0
        audio.playbackRate = rate
        setPreservesPitch(audio)

        // Watchdog determinístico baseado no durationMs real do manifesto
        const safeDuration = Number.isFinite(entry.durationMs) && entry.durationMs > 0 ? entry.durationMs : 4000
        const watchdogMs = Math.max(2000, Math.ceil(safeDuration / rate) + STATIC_WATCHDOG_BUFFER_MS)
        watchdogTimer = setTimeout(() => {
          if (reqId !== requestSeq) return
          stopAudio()
          finish(false)
        }, watchdogMs)

        try {
          const playResult = audio.play()
          if (playResult && typeof playResult.then === 'function') {
            playResult.catch((err: unknown) => {
              if (reqId !== requestSeq) {
                finish(false)
                return
              }
              const name = err instanceof Error ? err.name : ''
              // Bloqueio de autoplay (NotAllowedError): libera isSpeaking sem travar nem insistir em SpeechSynthesis
              if (name === 'NotAllowedError') {
                stopAudio()
                finish(false)
              } else {
                stopAudio()
                finish(true)
              }
            })
          }
        } catch {
          stopAudio()
          finish(true)
        }
      })
    },

    cancel() {
      ++requestSeq
      settleCurrent()
      fallback.cancel()
    },
  }
}

export const staticAudioTTS: StaticAudioTTSProvider = createStaticAudioTTS({ fallback: nativeTTS })

/** Pré-carrega os áudios da lição atual em background (respeitando o LRU de ~30 itens). */
export function prefetchLessonAudio(lesson: Lesson): void {
  const texts: string[] = []
  for (const ex of lesson.exercises) {
    if (ex.type === 'listening') texts.push(ex.audio)
    else if (ex.type === 'speaking') texts.push(ex.text)
    else if (ex.type === 'roleplay') {
      texts.push(ex.question)
      for (const s of ex.suggestedResponses) texts.push(s.text)
    }
  }
  void staticAudioTTS.prefetch(texts)
}

// ---------------------------------------------------------------------
// Provider nativo: SpeechRecognition (STT) com requestId incremental
// ---------------------------------------------------------------------

interface NativeRecognitionAlternative {
  transcript: string
  confidence: number
}
interface NativeRecognitionEvent {
  resultIndex: number
  results: ArrayLike<ArrayLike<NativeRecognitionAlternative> & { isFinal: boolean }>
}
interface NativeRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: NativeRecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type NativeRecognitionCtor = new () => NativeRecognition

function getRecognitionCtor(): NativeRecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: NativeRecognitionCtor; webkitSpeechRecognition?: NativeRecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

function createNativeSTT(): STTProvider {
  let current: NativeRecognition | null = null
  let requestSeq = 0

  return {
    name: 'web-speech-recognition',
    isSupported: () => !!getRecognitionCtor(),
    listen(opts = {}) {
      return new Promise<RecognitionResult>((resolve, reject) => {
        const Ctor = getRecognitionCtor()
        if (!Ctor) return reject(new SpeechError('not-supported'))

        const reqId = ++requestSeq
        const prev = current
        current = null
        try {
          prev?.abort()
        } catch {
          /* ignore */
        }

        const rec = new Ctor()
        current = rec
        rec.lang = opts.lang ?? 'en-US'
        rec.continuous = false
        rec.interimResults = true
        rec.maxAlternatives = 5

        let finalAlternatives: NativeRecognitionAlternative[] = []
        let interimText = ''
        let errorCode: SpeechErrorCode | null = null
        let settled = false

        const doneResolve = (val: RecognitionResult) => {
          if (settled) return
          settled = true
          resolve(val)
        }
        const doneReject = (err: SpeechError) => {
          if (settled) return
          settled = true
          reject(err)
        }

        rec.onresult = (e) => {
          if (reqId !== requestSeq) return
          let interim = ''
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const result = e.results[i]
            if (result.isFinal) {
              finalAlternatives = Array.from({ length: result.length }, (_, k) => result[k])
            } else {
              interim += result[0].transcript
            }
          }
          interimText = interim || interimText
          opts.onInterim?.(finalAlternatives[0]?.transcript ?? interim)
        }

        rec.onerror = (e) => {
          if (reqId !== requestSeq) return
          const map: Record<string, SpeechErrorCode> = {
            'not-allowed': 'not-allowed',
            'service-not-allowed': 'not-allowed',
            'audio-capture': 'audio-capture',
            'no-speech': 'no-speech',
            network: 'network',
            aborted: 'aborted',
          }
          errorCode = map[e.error] ?? 'unknown'
        }

        rec.onend = () => {
          if (current === rec) current = null
          if (reqId !== requestSeq) {
            doneReject(new SpeechError('aborted'))
            return
          }
          if (finalAlternatives.length > 0) {
            doneResolve({
              transcript: finalAlternatives[0].transcript.trim(),
              alternatives: finalAlternatives.map((a) => a.transcript.trim()),
              confidence: finalAlternatives[0].confidence,
            })
          } else if (interimText.trim()) {
            doneResolve({ transcript: interimText.trim(), alternatives: [interimText.trim()], confidence: 0.5 })
          } else {
            doneReject(new SpeechError(errorCode ?? 'no-speech'))
          }
        }

        try {
          rec.start()
        } catch {
          if (current === rec) current = null
          doneReject(new SpeechError('audio-capture'))
        }
      })
    },
    stop() {
      try {
        current?.stop()
      } catch {
        /* ignore */
      }
    },
    abort() {
      ++requestSeq
      const prev = current
      current = null
      try {
        prev?.abort()
      } catch {
        /* ignore */
      }
    },
  }
}

export const nativeSTT: STTProvider = createNativeSTT()

// ---------------------------------------------------------------------
// Registro de providers (TTS estático + fallback nativo / STT nativo)
// ---------------------------------------------------------------------

let activeTTS: TTSProvider = staticAudioTTS
let activeSTT: STTProvider = nativeSTT
let activeTTSOwner: symbol | null = null
let activeSTTOwner: symbol | null = null

/**
 * Registra providers customizados (sem credenciais no cliente):
 *  - TTS: provider de áudios pré-gerados hospedados em `public/audio/` ou CDN estática;
 *  - STT: provider que chama um endpoint proxy/BFF autenticado com rate limit.
 */
export function configureSpeechProviders(p: { tts?: TTSProvider; stt?: STTProvider }) {
  if (p.tts) activeTTS = p.tts
  if (p.stt) activeSTT = p.stt
}

// Aborta TTS/STT automaticamente se o app for minimizado ou fechado
if (typeof window !== 'undefined') {
  const abortOnLeave = () => {
    activeTTSOwner = null
    activeSTTOwner = null
    activeTTS.cancel()
    activeSTT.abort()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') abortOnLeave()
  })
  window.addEventListener('pagehide', abortOnLeave)
}

// ---------------------------------------------------------------------
// Hook React
// ---------------------------------------------------------------------

export function useSpeech(lang = 'en-US') {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<SpeechErrorCode | null>(null)

  const mounted = useRef(true)
  const ownerRef = useRef<symbol>(Symbol('useSpeech'))
  const speakSeqRef = useRef(0)
  const listenSeqRef = useRef(0)
  const listenDelayRef = useRef<number | null>(null)

  const clearListenDelay = useCallback(() => {
    if (listenDelayRef.current !== null) {
      window.clearTimeout(listenDelayRef.current)
      listenDelayRef.current = null
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    const owner = ownerRef.current

    const handleHidden = () => {
      if (document.visibilityState !== 'hidden') return
      clearListenDelay()
      ++speakSeqRef.current
      ++listenSeqRef.current
      if (mounted.current) {
        setIsSpeaking(false)
        setIsListening(false)
        setInterim('')
      }
    }
    const handlePageHide = () => {
      clearListenDelay()
      ++speakSeqRef.current
      ++listenSeqRef.current
      if (mounted.current) {
        setIsSpeaking(false)
        setIsListening(false)
        setInterim('')
      }
    }

    document.addEventListener('visibilitychange', handleHidden)
    window.addEventListener('pagehide', handlePageHide)

    return () => {
      mounted.current = false
      clearListenDelay()
      ++speakSeqRef.current
      ++listenSeqRef.current
      document.removeEventListener('visibilitychange', handleHidden)
      window.removeEventListener('pagehide', handlePageHide)
      if (activeTTSOwner === owner) {
        activeTTSOwner = null
        activeTTS.cancel()
      }
      if (activeSTTOwner === owner) {
        activeSTTOwner = null
        activeSTT.abort()
      }
    }
  }, [clearListenDelay])

  const speak = useCallback(
    async (text: string, rate = 1) => {
      clearListenDelay()
      ++listenSeqRef.current
      if (activeSTTOwner === ownerRef.current) activeSTTOwner = null
      activeSTT.abort()
      if (mounted.current) setIsListening(false)

      const reqId = ++speakSeqRef.current
      activeTTSOwner = ownerRef.current
      if (mounted.current) setIsSpeaking(true)
      try {
        await activeTTS.speak(text, { rate, lang })
      } finally {
        if (mounted.current && speakSeqRef.current === reqId) {
          setIsSpeaking(false)
        }
        if (activeTTSOwner === ownerRef.current && speakSeqRef.current === reqId) {
          activeTTSOwner = null
        }
      }
    },
    [lang, clearListenDelay],
  )

  const listen = useCallback(
    async (opts?: { delayMs?: number }): Promise<RecognitionResult | null> => {
      clearListenDelay()
      ++speakSeqRef.current
      if (activeTTSOwner === ownerRef.current) activeTTSOwner = null
      activeTTS.cancel()

      const reqId = ++listenSeqRef.current
      activeSTTOwner = ownerRef.current
      if (mounted.current) {
        setIsSpeaking(false)
        setError(null)
        setInterim('')
        setIsListening(true)
      }

      const delayMs = opts?.delayMs ?? 0
      if (delayMs > 0) {
        await new Promise<void>((resolve) => {
          listenDelayRef.current = window.setTimeout(() => {
            listenDelayRef.current = null
            resolve()
          }, delayMs)
        })
        if (!mounted.current || listenSeqRef.current !== reqId) {
          if (mounted.current && listenSeqRef.current === reqId) setIsListening(false)
          return null
        }
      }

      try {
        const result = await activeSTT.listen({
          lang,
          onInterim: (t) => {
            if (mounted.current && listenSeqRef.current === reqId) setInterim(t)
          },
        })
        if (!mounted.current || listenSeqRef.current !== reqId) return null
        return result
      } catch (err) {
        const code = err instanceof SpeechError ? err.code : 'unknown'
        if (mounted.current && listenSeqRef.current === reqId && code !== 'aborted') {
          setError(code)
        }
        return null
      } finally {
        if (mounted.current && listenSeqRef.current === reqId) {
          setIsListening(false)
        }
        if (activeSTTOwner === ownerRef.current && listenSeqRef.current === reqId) {
          activeSTTOwner = null
        }
      }
    },
    [lang, clearListenDelay],
  )

  const stopListening = useCallback(() => {
    clearListenDelay()
    activeSTT.stop()
  }, [clearListenDelay])

  const cancel = useCallback(() => {
    clearListenDelay()
    ++speakSeqRef.current
    ++listenSeqRef.current
    activeTTSOwner = null
    activeSTTOwner = null
    activeTTS.cancel()
    activeSTT.abort()
    if (mounted.current) {
      setIsSpeaking(false)
      setIsListening(false)
      setInterim('')
    }
  }, [clearListenDelay])

  const clearError = useCallback(() => setError(null), [])

  return {
    speak,
    listen,
    stopListening,
    cancel,
    isSpeaking,
    isListening,
    interim,
    error,
    errorMessage: error ? SPEECH_ERROR_MESSAGES[error] : null,
    clearError,
    ttsSupported: activeTTS.isSupported(),
    sttSupported: activeSTT.isSupported(),
  }
}
