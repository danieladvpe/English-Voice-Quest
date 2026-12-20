import { useCallback, useEffect, useRef, useState } from 'react'

// =====================================================================
// Motor de Voz e Áudio do SpeakQuest
// ---------------------------------------------------------------------
// Arquitetura por "providers": o app só conversa com as interfaces
// TTSProvider / STTProvider. Hoje usamos a Web Speech API nativa
// (100% gratuita, sem segredos no cliente).
//
// Diretriz de evolução segura e de baixo custo:
//  - TTS do currículo estático: pré-gerar arquivos .opus/.mp3 em build
//    e servir via CDN (custo recorrente próximo de zero, sem chamar API
//    paga por replay e sem expor credenciais no cliente).
//  - STT externo (opcional): enviar áudio para um BFF/proxy autenticado
//    no servidor (ex.: Cloudflare Worker / Vercel Function) com rate
//    limiting, limite de duração/tamanho e credenciais apenas em env
//    vars do servidor — NUNCA embutir chaves de API no bundle cliente.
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
    // Dispara carregamento assíncrono em Chrome/Android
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
  let deferTimer: number | null = null
  let startWatchdog: number | null = null
  let maxWatchdog: number | null = null
  let activeSettle: (() => void) | null = null

  const clearTimers = () => {
    if (deferTimer !== null) {
      window.clearTimeout(deferTimer)
      deferTimer = null
    }
    if (startWatchdog !== null) {
      window.clearTimeout(startWatchdog)
      startWatchdog = null
    }
    if (maxWatchdog !== null) {
      window.clearTimeout(maxWatchdog)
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
                window.clearTimeout(startWatchdog)
                startWatchdog = null
              }
            }
            utter.onend = finishIfCurrent
            utter.onerror = finishIfCurrent

            // Watchdog de autoplay bloqueado: evita isSpeaking travado se o SO bloquear sem disparar onerror
            startWatchdog = window.setTimeout(() => {
              if (reqId !== requestSeq) return
              if (!started && !synth.speaking && !synth.pending) {
                finishIfCurrent()
              }
            }, AUTOPLAY_START_WATCHDOG_MS)

            // Watchdog de duração máxima (bug conhecido do Chrome Android quando onend não dispara)
            const estimatedMaxMs = Math.max(
              4500,
              Math.min(25000, Math.ceil((text.length / Math.max(rate, 0.5)) * 180) + 3500),
            )
            maxWatchdog = window.setTimeout(() => {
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

          // Evita chamar cancel() colado em speak() no Chromium/Android
          if (synth.speaking || synth.pending) {
            try {
              synth.cancel()
            } catch {
              /* ignore */
            }
            deferTimer = window.setTimeout(() => {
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
// Provider nativo: SpeechRecognition (STT) com requestId incremental
// ---------------------------------------------------------------------

// Tipagem mínima local (a API ainda não faz parte de todas as libs DOM do TS)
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
            // Usuário soltou o botão antes do resultado "final": usa o parcial.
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
// Registro de providers (TTS estático em CDN / STT via proxy autenticado)
// ---------------------------------------------------------------------

let activeTTS: TTSProvider = nativeTTS
let activeSTT: STTProvider = nativeSTT
let activeTTSOwner: symbol | null = null
let activeSTTOwner: symbol | null = null

/**
 * Registra providers customizados (sem credenciais no cliente):
 *  - TTS: provider de áudios pré-gerados hospedados em CDN estática;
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
      // Só cancela o singleton global se esta instância ainda for a dona (evita race condition em transições)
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

      // Pequeno atraso opcional após o beep de sfx.micOn() para evitar captura acústica do próprio alerta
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
