import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createStaticAudioTTS,
  type AudioElementLike,
  type TTSProvider,
} from '../useSpeech'
import { lookupAudioManifest, normalizeAudioText, type AudioManifestEntry } from '../../data/audioManifest'

function createMockAudio(options: { supportsOpus?: boolean; playBehavior?: 'auto-end' | 'hang' | 'error' | 'not-allowed' } = {}) {
  const supportsOpus = options.supportsOpus ?? true
  const playBehavior = options.playBehavior ?? 'auto-end'
  const played: { src: string; playbackRate: number; preservesPitch?: boolean }[] = []

  const audio: AudioElementLike = {
    src: '',
    currentTime: 0,
    playbackRate: 1,
    preservesPitch: false,
    onended: null,
    onerror: null,
    canPlayType(type: string) {
      if (type.includes('opus')) return supportsOpus ? 'probably' : ''
      if (type.includes('mpeg')) return 'probably'
      return ''
    },
    play() {
      played.push({ src: this.src, playbackRate: this.playbackRate, preservesPitch: this.preservesPitch })
      if (playBehavior === 'not-allowed') {
        const err = new Error('Autoplay blocked')
        err.name = 'NotAllowedError'
        return Promise.reject(err)
      }
      if (playBehavior === 'error') {
        queueMicrotask(() => this.onerror?.())
        return Promise.resolve()
      }
      if (playBehavior === 'auto-end') {
        queueMicrotask(() => this.onended?.())
      }
      return Promise.resolve()
    },
    pause: vi.fn(),
  }

  return { audio, played }
}

function createMockFallback(): TTSProvider & { calls: { text: string; rate?: number }[]; cancelCount: number } {
  const calls: { text: string; rate?: number }[] = []
  return {
    name: 'mock-native-tts',
    calls,
    cancelCount: 0,
    isSupported: () => true,
    async speak(text, opts) {
      calls.push({ text, rate: opts?.rate })
    },
    cancel() {
      this.cancelCount++
    },
  }
}

const SAMPLE_MANIFEST: Record<string, AudioManifestEntry> = {
  'Hello, how are you?': {
    path: 'u1/aaaa111122',
    voice: 'en-US-AriaNeural',
    durationMs: 1200,
    codecs: ['opus', 'mp3'],
  },
  'Nice to meet you.': {
    path: 'u1/bbbb333344',
    voice: 'en-US-AriaNeural',
    durationMs: 1100,
    codecs: ['opus', 'mp3'],
  },
  'Good morning! See you later.': {
    path: 'u1/cccc555566',
    voice: 'en-US-AriaNeural',
    durationMs: 1500,
    codecs: ['opus', 'mp3'],
  },
}

describe('audioManifest & createStaticAudioTTS', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('normaliza espaços no lookup do manifesto e retorna undefined fora do mapa', () => {
    expect(normalizeAudioText('  Hello,   how are you?  ')).toBe('Hello, how are you?')
    expect(lookupAudioManifest('  Hello,   how   are you? ', SAMPLE_MANIFEST)?.path).toBe('u1/aaaa111122')
    expect(lookupAudioManifest('My name is Maria.', SAMPLE_MANIFEST)).toBeUndefined()
  })

  it('seleciona .opus quando suportado, .mp3 como fallback e aplica playbackRate + preservesPitch', async () => {
    const fetchedUrls: string[] = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      fetchedUrls.push(String(input))
      return { ok: true, blob: async () => new Blob(['audio']) } as unknown as Response
    })

    // 1) Navegador com suporte a Opus
    const opusMock = createMockAudio({ supportsOpus: true })
    const fallback1 = createMockFallback()
    let seq = 0
    const ttsOpus = createStaticAudioTTS({
      manifest: SAMPLE_MANIFEST,
      baseUrl: './audio/',
      fallback: fallback1,
      fetchImpl: fetchMock,
      createAudio: () => opusMock.audio,
      createObjectURL: () => `blob:test-${++seq}`,
      revokeObjectURL: vi.fn(),
    })

    await ttsOpus.speak('Hello, how are you?', { rate: 0.7 })
    expect(fetchedUrls[0]).toBe('./audio/u1/aaaa111122.opus')
    expect(opusMock.played[0]).toEqual({ src: 'blob:test-1', playbackRate: 0.7, preservesPitch: true })
    expect(fallback1.calls).toHaveLength(0)

    // 2) Navegador sem suporte a Opus (usa .mp3)
    const mp3Mock = createMockAudio({ supportsOpus: false })
    const fallback2 = createMockFallback()
    const ttsMp3 = createStaticAudioTTS({
      manifest: SAMPLE_MANIFEST,
      baseUrl: './audio/',
      fallback: fallback2,
      fetchImpl: fetchMock,
      createAudio: () => mp3Mock.audio,
      createObjectURL: () => `blob:mp3-${++seq}`,
      revokeObjectURL: vi.fn(),
    })

    await ttsMp3.speak('Hello, how are you?', { rate: 1.25 })
    expect(fetchedUrls[1]).toBe('./audio/u1/aaaa111122.mp3')
    expect(mp3Mock.played[0].playbackRate).toBe(1.25)
    expect(fallback2.calls).toHaveLength(0)
  })

  it('faz fallback silencioso para nativeTTS em frase fora do manifesto, HTTP 404 ou erro de decodificação', async () => {
    const fallback = createMockFallback()
    const mockAudio = createMockAudio({ playBehavior: 'error' })
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('bbbb333344')) {
        return { ok: false, status: 404 } as unknown as Response
      }
      return { ok: true, blob: async () => new Blob(['corrupt']) } as unknown as Response
    })

    const tts = createStaticAudioTTS({
      manifest: SAMPLE_MANIFEST,
      baseUrl: './audio/',
      fallback,
      fetchImpl: fetchMock,
      createAudio: () => mockAudio.audio,
      createObjectURL: () => 'blob:corrupt',
      revokeObjectURL: vi.fn(),
    })

    // 1) Frase personalizada fora do manifesto -> cai direto no fallback sem fetch
    await tts.speak('My name is Maria.', { rate: 0.9 })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(fallback.calls[0]).toEqual({ text: 'My name is Maria.', rate: 0.9 })

    // 2) HTTP 404 -> cai no fallback
    await tts.speak('Nice to meet you.', { rate: 1 })
    expect(fallback.calls[1]).toEqual({ text: 'Nice to meet you.', rate: 1 })

    // 3) Erro de decodificação (audio.onerror) -> cai no fallback
    await tts.speak('Hello, how are you?', { rate: 0.7 })
    expect(fallback.calls[2]).toEqual({ text: 'Hello, how are you?', rate: 0.7 })
  })

  it('ignora requestId obsoleto quando nova fala ou cancel() interrompe fetch pendente', async () => {
    let resolveFirstFetch!: (res: Response) => void
    const firstFetchPromise = new Promise<Response>((r) => {
      resolveFirstFetch = r
    })

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (String(input).includes('aaaa111122')) return firstFetchPromise
      return Promise.resolve({ ok: true, blob: async () => new Blob(['b']) } as unknown as Response)
    })

    const { audio, played } = createMockAudio({ playBehavior: 'auto-end' })
    const fallback = createMockFallback()
    let id = 0
    const tts = createStaticAudioTTS({
      manifest: SAMPLE_MANIFEST,
      baseUrl: './audio/',
      fallback,
      fetchImpl: fetchMock,
      createAudio: () => audio,
      createObjectURL: () => `blob:req-${++id}`,
      revokeObjectURL: vi.fn(),
    })

    // Dispara A (fica pendente no fetch) e em seguida B (preempta A)
    const speakA = tts.speak('Hello, how are you?')
    const speakB = tts.speak('Nice to meet you.')
    await speakB

    // Agora resolve o fetch atrasado de A (ou falha 404) — não pode tocar nem chamar fallback
    resolveFirstFetch({ ok: false, status: 404 } as unknown as Response)
    await speakA

    expect(played).toHaveLength(1)
    expect(played[0].src).toBe('blob:req-1')
    expect(fallback.calls).toHaveLength(0)

    // Cancelamento durante fetch pendente também aborta silenciosamente
    let resolveCancelFetch!: (res: Response) => void
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => { resolveCancelFetch = r }))
    const speakC = tts.speak('Good morning! See you later.')
    tts.cancel()
    resolveCancelFetch({ ok: true, blob: async () => new Blob(['c']) } as unknown as Response)
    await speakC

    expect(played).toHaveLength(1)
    expect(fallback.calls).toHaveLength(0)
  })

  it('aplica evicção LRU (revogando ObjectURL) e watchdog baseado em durationMs', async () => {
    vi.useFakeTimers()
    const revoked: string[] = []
    let seq = 0
    const fetchMock = vi.fn(async () => ({ ok: true, blob: async () => new Blob(['ok']) }) as unknown as Response)
    const { audio } = createMockAudio({ playBehavior: 'hang' })
    const fallback = createMockFallback()

    const tts = createStaticAudioTTS({
      manifest: SAMPLE_MANIFEST,
      baseUrl: './audio/',
      fallback,
      maxCacheEntries: 2,
      fetchImpl: fetchMock,
      createAudio: () => audio,
      createObjectURL: () => `blob:lru-${++seq}`,
      revokeObjectURL: (u) => revoked.push(u),
    })

    // Prefetch de 3 frases com limite LRU=2 deve revogar a 1ª URL criada
    await tts.prefetch(['Hello, how are you?', 'Nice to meet you.', 'Good morning! See you later.'])
    expect(revoked).toEqual(['blob:lru-1'])

    // Watchdog baseado em durationMs (1500ms / 1.0 + 2500ms = 4000ms) resolve mesmo sem onended
    let resolved = false
    const speakPromise = tts.speak('Good morning! See you later.', { rate: 1 }).then(() => {
      resolved = true
    })

    await vi.advanceTimersByTimeAsync(3900)
    expect(resolved).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    await speakPromise
    expect(resolved).toBe(true)
  })
})
