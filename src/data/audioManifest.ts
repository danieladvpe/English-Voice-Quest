// =====================================================================
// Manifesto de áudios pré-gerados (public/audio/<unit>/<hash>.{opus,mp3})
// Gerado de forma incremental por `npm run audio:generate` ($0, sem chaves
// no cliente). Frases ausentes do mapa caem automaticamente no nativeTTS.
// =====================================================================

export type AudioCodec = 'opus' | 'mp3'

export interface AudioManifestEntry {
  /** Caminho relativo a `./audio/`, sem extensão (ex.: "u1/a8f3c19b2e"). */
  path: string
  /** Identificador da voz usada na geração (ex.: "en-US-AriaNeural"). */
  voice: string
  /** Duração real do áudio em ms (usada pelo watchdog sem heurística). */
  durationMs: number
  /** Codecs disponíveis em public/audio/. */
  codecs: AudioCodec[]
}

/** Normaliza texto para lookup determinístico no manifesto. */
export function normalizeAudioText(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

/** Busca uma entrada no manifesto pelo texto normalizado. */
export function lookupAudioManifest(
  text: string,
  manifest: Record<string, AudioManifestEntry> = AUDIO_MANIFEST,
): AudioManifestEntry | undefined {
  return manifest[normalizeAudioText(text)]
}

/**
 * Mapa preenchido automaticamente por `scripts/generate-audio.mjs`.
 * Enquanto vazio ou parcial, `createStaticAudioTTS` faz fallback silencioso
 * para `SpeechSynthesis` (nativeTTS).
 */
export const AUDIO_MANIFEST: Record<string, AudioManifestEntry> = {
  "All confidential information disclosed under this agreement shall remain protected.": {
    "path": "u10/09a53433c2",
    "voice": "en-US-AriaNeural",
    "durationMs": 5607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "All of a sudden, the lights went out.": {
    "path": "u6/864bed28b8",
    "voice": "en-US-AriaNeural",
    "durationMs": 2983,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "And where will you be staying?": {
    "path": "u3/780b8afea8",
    "voice": "en-US-EricNeural",
    "durationMs": 2311,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Anyway, long story short, we missed the flight.": {
    "path": "u6/e10f81d547",
    "voice": "en-US-AriaNeural",
    "durationMs": 4007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Are you lost? Can I help you?": {
    "path": "u4/d039ea8b32",
    "voice": "en-US-AriaNeural",
    "durationMs": 3607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Are you paying together or separately?": {
    "path": "u2/8cbfe7747b",
    "voice": "en-US-AriaNeural",
    "durationMs": 2911,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Are you ready to order?": {
    "path": "u2/cddae6cdae",
    "voice": "en-US-AnaNeural",
    "durationMs": 2215,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Because delaying the transition will only increase our technical debt.": {
    "path": "u9/4a722a220a",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Because early adoption gives us a decisive competitive advantage.": {
    "path": "u9/ee8135f339",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Between you and me, do you think their proposal holds water?": {
    "path": "u11/bfae051eee",
    "voice": "en-US-JennyNeural",
    "durationMs": 4007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Boarding will begin at gate twelve in twenty minutes.": {
    "path": "u3/daef2fe12e",
    "voice": "en-US-AriaNeural",
    "durationMs": 3807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Breakfast is served from seven to ten in the lobby.": {
    "path": "u3/1ecb1bc465",
    "voice": "en-US-AriaNeural",
    "durationMs": 3707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "By aligning our incentives, we create sustainable value for all stakeholders.": {
    "path": "u9/7e868a9dd8",
    "voice": "en-US-AriaNeural",
    "durationMs": 5607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can I get a large coffee, please?": {
    "path": "u2/a7170f82e3",
    "voice": "en-US-AriaNeural",
    "durationMs": 2959,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can I get a latte, please?": {
    "path": "u2/79f9525228",
    "voice": "en-US-AriaNeural",
    "durationMs": 2671,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can I pay by card?": {
    "path": "u2/3234445806",
    "voice": "en-US-AriaNeural",
    "durationMs": 2143,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can I see your passport and boarding pass?": {
    "path": "u3/039d45b02a",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can I take a rain check? I am completely exhausted.": {
    "path": "u8/36e4f5e926",
    "voice": "en-US-AriaNeural",
    "durationMs": 4807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can I try this on?": {
    "path": "u4/c729d0f99e",
    "voice": "en-US-AriaNeural",
    "durationMs": 2095,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can we push the meeting to Friday?": {
    "path": "u5/bd5d4195be",
    "voice": "en-US-AriaNeural",
    "durationMs": 2647,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can we see the menu, please?": {
    "path": "u2/a6d0c41518",
    "voice": "en-US-AriaNeural",
    "durationMs": 2695,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can you send me a summary after the call?": {
    "path": "u5/74ae472dd4",
    "voice": "en-US-MichelleNeural",
    "durationMs": 2839,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Can you tell me when to get off?": {
    "path": "u4/e78dd7b198",
    "voice": "en-US-AriaNeural",
    "durationMs": 2599,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Correlation does not necessarily imply causation in this dataset.": {
    "path": "u9/337550920a",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Could I have a window seat, please?": {
    "path": "u3/a68c2bc782",
    "voice": "en-US-AriaNeural",
    "durationMs": 2911,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Could I have some milk on the side?": {
    "path": "u2/ddd6b0f990",
    "voice": "en-US-AriaNeural",
    "durationMs": 2671,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Could we get the check, please?": {
    "path": "u2/b12da8c61a",
    "voice": "en-US-AriaNeural",
    "durationMs": 2623,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Could we have a few more minutes?": {
    "path": "u2/637392cd7b",
    "voice": "en-US-AriaNeural",
    "durationMs": 2551,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Could you speak more slowly, please?": {
    "path": "u1/0749266e93",
    "voice": "en-US-AriaNeural",
    "durationMs": 3107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Culture eats strategy for breakfast when incentives are misaligned.": {
    "path": "u12/004dcc0ced",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Despite macroeconomic headwinds, our recurring revenue grew steadily.": {
    "path": "u10/9c0c8ff4e3",
    "voice": "en-US-AriaNeural",
    "durationMs": 5307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Did you hear that the trip might be postponed?": {
    "path": "u8/934c1f4f53",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Do not give up just because things got tough.": {
    "path": "u8/f91e4bd284",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Do you have an estimate on when the platform will be back online?": {
    "path": "u7/cd3619527f",
    "voice": "en-US-AriaNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Do you have any bags to check?": {
    "path": "u3/c3905f9c01",
    "voice": "en-US-JennyNeural",
    "durationMs": 2455,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Do you mind if I connect with you on LinkedIn?": {
    "path": "u5/cfe884cd80",
    "voice": "en-US-AriaNeural",
    "durationMs": 3107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Do you not think full automation risks alienating our core users?": {
    "path": "u9/ca7bc36f50",
    "voice": "en-US-AnaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Does this train stop at Central Park?": {
    "path": "u4/04afe87e39",
    "voice": "en-US-AriaNeural",
    "durationMs": 3007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Don't sweat it, mistakes happen to everyone.": {
    "path": "u8/c0ffb44da4",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Either party may terminate the agreement upon written notice.": {
    "path": "u10/aad999b049",
    "voice": "en-US-AriaNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Embrace discomfort, because every meaningful breakthrough happens outside your comfort zone.": {
    "path": "u12/b6541215bf",
    "voice": "en-US-AriaNeural",
    "durationMs": 6107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Everything is back up and running smoothly now.": {
    "path": "u7/1c57a2f1eb",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Everything was delicious, thank you!": {
    "path": "u2/152008aad6",
    "voice": "en-US-AriaNeural",
    "durationMs": 3007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Excuse me, can you help me?": {
    "path": "u1/ad95d5c50f",
    "voice": "en-US-AriaNeural",
    "durationMs": 2695,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Excuse me, do you speak English?": {
    "path": "u1/715e686773",
    "voice": "en-US-ChristopherNeural",
    "durationMs": 2959,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Excuse me, how do I get to the train station?": {
    "path": "u4/6f42f84cc9",
    "voice": "en-US-AriaNeural",
    "durationMs": 3607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Fluency is built through deliberate practice and relentless curiosity.": {
    "path": "u12/f77e41d09d",
    "voice": "en-US-AriaNeural",
    "durationMs": 4807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "For here or to go?": {
    "path": "u2/96425b1371",
    "voice": "en-US-AriaNeural",
    "durationMs": 2095,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "From a strategic standpoint, this investment will pay off in the long run.": {
    "path": "u9/32eedd101e",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Go straight and turn left at the second light.": {
    "path": "u4/4ba402d224",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Good morning! See you later.": {
    "path": "u1/39f840d5fe",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Had we not offered a performance guarantee, they would have walked away.": {
    "path": "u11/e5d57f1cd6",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Have you ever traveled abroad?": {
    "path": "u6/be134e544f",
    "voice": "en-US-AriaNeural",
    "durationMs": 2503,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Have you managed to go over the quarterly figures yet?": {
    "path": "u8/394cebcced",
    "voice": "en-US-AriaNeural",
    "durationMs": 3707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Have you reviewed the intellectual property provisions in the draft?": {
    "path": "u10/419ebf30b9",
    "voice": "en-US-ChristopherNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hello, how are you?": {
    "path": "u1/81ad61fa96",
    "voice": "en-US-AriaNeural",
    "durationMs": 2287,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hey, are you up for grabbing a bite tonight?": {
    "path": "u8/cd4c1a9e64",
    "voice": "en-US-GuyNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hey! How was your weekend?": {
    "path": "u1/5a7d6eeaa4",
    "voice": "en-US-MichelleNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hi Alex! What brings you to the conference?": {
    "path": "u5/9b9e2ae102",
    "voice": "en-US-AriaNeural",
    "durationMs": 4407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hi there! What can I get for you?": {
    "path": "u2/5b4bd63e4b",
    "voice": "en-US-GuyNeural",
    "durationMs": 3707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hi, I don't think we've met. I'm Alex.": {
    "path": "u5/27f455cb89",
    "voice": "en-US-GuyNeural",
    "durationMs": 4407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hi, I have a reservation under Silva.": {
    "path": "u3/20c950ed69",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hi! Are you looking for anything in particular?": {
    "path": "u4/5ec2f630f7",
    "voice": "en-US-MichelleNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Hi! I'm Emma. What's your name?": {
    "path": "u1/790991b228",
    "voice": "en-US-AnaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "High switching costs and regulatory approvals create a formidable moat.": {
    "path": "u12/154057b3d1",
    "voice": "en-US-AriaNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Honestly, I was so relieved.": {
    "path": "u6/05a698b397",
    "voice": "en-US-AriaNeural",
    "durationMs": 2863,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How do you plan to mitigate the operational risks in the new market?": {
    "path": "u10/4366e5c970",
    "voice": "en-US-MichelleNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How long are you planning to stay?": {
    "path": "u3/2018a2a362",
    "voice": "en-US-AriaNeural",
    "durationMs": 2575,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How much is this jacket?": {
    "path": "u4/1b10fc439e",
    "voice": "en-US-AriaNeural",
    "durationMs": 2311,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How on earth did you manage to salvage that deal at the eleventh hour?": {
    "path": "u11/38d962ba1d",
    "voice": "en-US-ChristopherNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How was everything tonight?": {
    "path": "u2/dd4176e5ff",
    "voice": "en-US-AnaNeural",
    "durationMs": 2455,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How will the new regulations impact our long-term profitability?": {
    "path": "u10/0f02bfb2d2",
    "voice": "en-US-MichelleNeural",
    "durationMs": 4307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How would you describe your leadership philosophy during periods of rapid transformation?": {
    "path": "u12/90d9a1bb00",
    "voice": "en-US-MichelleNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "How would you like your steak?": {
    "path": "u2/6c0033d6f3",
    "voice": "en-US-AnaNeural",
    "durationMs": 2407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I agree with most of it.": {
    "path": "u5/fd6acfa9e9",
    "voice": "en-US-AriaNeural",
    "durationMs": 2431,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I am still looking into a few discrepancies.": {
    "path": "u8/39550f5d7a",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I come from Brazil.": {
    "path": "u1/45df7b5f07",
    "voice": "en-US-AriaNeural",
    "durationMs": 2191,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I foster psychological safety so people can innovate without fear of failure.": {
    "path": "u12/4a6593cc2c",
    "voice": "en-US-AriaNeural",
    "durationMs": 5307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I have a lot on my plate right now, so I can't take on new tasks.": {
    "path": "u8/418d63bc61",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I have nothing to declare.": {
    "path": "u3/1b5612d314",
    "voice": "en-US-AriaNeural",
    "durationMs": 2359,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I live in a big city.": {
    "path": "u1/17f5fefd19",
    "voice": "en-US-AriaNeural",
    "durationMs": 2335,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I ran into an old friend at the grocery store.": {
    "path": "u8/0d6d0795d5",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I see where you are coming from, however I have a different perspective.": {
    "path": "u7/70197dd55e",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I set a clear strategic direction while empowering teams with autonomy and accountability.": {
    "path": "u12/fb91c8b497",
    "voice": "en-US-AriaNeural",
    "durationMs": 6007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I take your point, yet automation actually frees the team for deeper support.": {
    "path": "u9/0199d74fd4",
    "voice": "en-US-AriaNeural",
    "durationMs": 5407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I think it's a good idea, but the timeline is tight.": {
    "path": "u5/6e1c03cfa0",
    "voice": "en-US-AriaNeural",
    "durationMs": 3907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I thrive in ambiguous environments where strategic clarity has to be built from scratch.": {
    "path": "u12/752050b26d",
    "voice": "en-US-AriaNeural",
    "durationMs": 5807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I was really nervous at first.": {
    "path": "u6/2a7334151e",
    "voice": "en-US-AriaNeural",
    "durationMs": 2695,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I work in marketing for a tech company.": {
    "path": "u5/3fbe72757b",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I work in sales. I just started last week.": {
    "path": "u5/7de6b0d168",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I would be inclined to exercise caution before jumping to conclusions.": {
    "path": "u11/0b35c29b3b",
    "voice": "en-US-AriaNeural",
    "durationMs": 4807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I would love to, count me in!": {
    "path": "u8/bfb543ef30",
    "voice": "en-US-AriaNeural",
    "durationMs": 2743,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'd like a black coffee, please.": {
    "path": "u2/026a087ba4",
    "voice": "en-US-AriaNeural",
    "durationMs": 2959,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'd like a cappuccino to go.": {
    "path": "u2/0a5123b4fd",
    "voice": "en-US-AriaNeural",
    "durationMs": 2671,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'd love to hear more about your project.": {
    "path": "u5/b268125d8f",
    "voice": "en-US-AriaNeural",
    "durationMs": 3107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm a software developer on the mobile team.": {
    "path": "u5/4b3e995529",
    "voice": "en-US-AriaNeural",
    "durationMs": 3307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm allergic to peanuts.": {
    "path": "u2/bbe692c404",
    "voice": "en-US-AriaNeural",
    "durationMs": 2407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm Daniel, nice to meet you.": {
    "path": "u1/e5c293f57a",
    "voice": "en-US-AriaNeural",
    "durationMs": 2815,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm from Brazil.": {
    "path": "u1/a394583027",
    "voice": "en-US-AriaNeural",
    "durationMs": 1999,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm going to visit my parents.": {
    "path": "u6/54f3bb5cbb",
    "voice": "en-US-AriaNeural",
    "durationMs": 2599,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm here on a business trip.": {
    "path": "u3/df0151e6a3",
    "voice": "en-US-AriaNeural",
    "durationMs": 2527,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm here on vacation.": {
    "path": "u3/10f212a207",
    "voice": "en-US-AriaNeural",
    "durationMs": 2287,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm in charge of the sales team.": {
    "path": "u5/1fa68d67fb",
    "voice": "en-US-AriaNeural",
    "durationMs": 2695,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm just looking, thanks.": {
    "path": "u4/193c08d5d7",
    "voice": "en-US-AriaNeural",
    "durationMs": 2599,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm looking forward to the holidays.": {
    "path": "u6/60691a9bef",
    "voice": "en-US-AriaNeural",
    "durationMs": 2839,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm sorry, I don't understand.": {
    "path": "u1/9eeea6a8d9",
    "voice": "en-US-AriaNeural",
    "durationMs": 2983,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm staying at a hotel downtown.": {
    "path": "u3/3591572216",
    "voice": "en-US-AriaNeural",
    "durationMs": 2911,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm staying at the Hilton downtown.": {
    "path": "u3/03abc75374",
    "voice": "en-US-AriaNeural",
    "durationMs": 2863,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm staying with a friend.": {
    "path": "u3/f69d2bd3a6",
    "voice": "en-US-AriaNeural",
    "durationMs": 2311,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I'm thinking about changing careers next year.": {
    "path": "u6/834cefbd71",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I've been with the company for about three years.": {
    "path": "u5/e3f656f9df",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "I've never been to Europe, but I'd love to go.": {
    "path": "u6/45b32146e7",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "If everything goes well, I'll move abroad next year.": {
    "path": "u6/5f168c87f1",
    "voice": "en-US-AriaNeural",
    "durationMs": 3907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "If we fail to act now, we risk falling behind our main competitors.": {
    "path": "u9/76d3ced914",
    "voice": "en-US-AriaNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "If you could leave our audience with one core message today, what would it be?": {
    "path": "u12/23996c1f94",
    "voice": "en-US-JennyNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "In a nutshell, customer retention is up and acquisition costs are down.": {
    "path": "u11/7b998a9d6f",
    "voice": "en-US-AriaNeural",
    "durationMs": 5307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "In conclusion, the fundamentals of our business remain exceptionally strong.": {
    "path": "u10/738a72bb97",
    "voice": "en-US-AriaNeural",
    "durationMs": 5307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "In the short term there are adjustments, but our long-term outlook remains positive.": {
    "path": "u10/78ab142aa2",
    "voice": "en-US-AriaNeural",
    "durationMs": 5607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Is there any flexibility on the delivery timeline?": {
    "path": "u7/e733bbf3ab",
    "voice": "en-US-MichelleNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It addresses the main bottleneck our customers have been complaining about.": {
    "path": "u9/2574577e7a",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It is not entirely inconceivable that the market could rebound.": {
    "path": "u11/28074aa747",
    "voice": "en-US-AriaNeural",
    "durationMs": 4607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It took me a while to figure out how the system works.": {
    "path": "u8/02629a19b0",
    "voice": "en-US-AriaNeural",
    "durationMs": 3907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It turns out the solution was much simpler than we thought.": {
    "path": "u8/5c2acd77d1",
    "voice": "en-US-AriaNeural",
    "durationMs": 4007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It was great talking to you.": {
    "path": "u5/7beaa787d7",
    "voice": "en-US-AriaNeural",
    "durationMs": 2407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It was great, thanks!": {
    "path": "u1/c60baabe5c",
    "voice": "en-US-AriaNeural",
    "durationMs": 2455,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It was great, thanks.": {
    "path": "u2/2a685eef05",
    "voice": "en-US-AriaNeural",
    "durationMs": 2431,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It was one of the most amazing experiences I've ever had.": {
    "path": "u6/149b47ced8",
    "voice": "en-US-AriaNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It was relaxing. And yours?": {
    "path": "u1/f1d2e31019",
    "voice": "en-US-AriaNeural",
    "durationMs": 3807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It was touch and go, but addressing their core objection turned the tide.": {
    "path": "u11/6fb153c488",
    "voice": "en-US-AriaNeural",
    "durationMs": 4807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It's about a ten-minute walk from here.": {
    "path": "u4/561fcbb30d",
    "voice": "en-US-AriaNeural",
    "durationMs": 2911,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "It's just around the corner.": {
    "path": "u4/562db6441d",
    "voice": "en-US-AriaNeural",
    "durationMs": 2455,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Just one-way, thanks.": {
    "path": "u4/b4da1d2368",
    "voice": "en-US-AriaNeural",
    "durationMs": 2479,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Keep the change.": {
    "path": "u2/485f19caa8",
    "voice": "en-US-AriaNeural",
    "durationMs": 1975,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Language is not merely a tool for communication; it is a bridge across cultures.": {
    "path": "u12/35fad5f222",
    "voice": "en-US-AriaNeural",
    "durationMs": 5707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let me know if you need anything.": {
    "path": "u5/9559222dd1",
    "voice": "en-US-AriaNeural",
    "durationMs": 2575,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let me know when you get back in town.": {
    "path": "u8/737529d555",
    "voice": "en-US-AriaNeural",
    "durationMs": 2911,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let us not beat around the bush; we need to address the elephant in the room.": {
    "path": "u11/f773a7cda9",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let us take a step back and look at the bigger picture.": {
    "path": "u7/b6a25d4cef",
    "voice": "en-US-AriaNeural",
    "durationMs": 3607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let us try to find a middle ground that works for everyone.": {
    "path": "u7/719ef7087f",
    "voice": "en-US-AriaNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let us turn our attention to the key performance indicators.": {
    "path": "u10/f9773a5fcb",
    "voice": "en-US-AriaNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let us wrap up for today and pick this up tomorrow.": {
    "path": "u8/d416bb5f6c",
    "voice": "en-US-AriaNeural",
    "durationMs": 3807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let's get started. The first item on the agenda is the budget.": {
    "path": "u5/6c3caf6bd1",
    "voice": "en-US-AriaNeural",
    "durationMs": 5407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let's keep in touch.": {
    "path": "u5/993c99747c",
    "voice": "en-US-AriaNeural",
    "durationMs": 2191,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Let's not point fingers; let's focus on fixing the issue.": {
    "path": "u7/7d9d9c9e4d",
    "voice": "en-US-AriaNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Little did we know that this decision would transform the industry.": {
    "path": "u11/e4d82ee6d2",
    "voice": "en-US-AriaNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Medium rare, please.": {
    "path": "u2/54314f0b38",
    "voice": "en-US-AriaNeural",
    "durationMs": 2575,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "My flight has been delayed.": {
    "path": "u3/e54b57f522",
    "voice": "en-US-AriaNeural",
    "durationMs": 2407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "My goal is to speak English fluently by the end of the year.": {
    "path": "u6/7ab43c34a0",
    "voice": "en-US-AriaNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "My name is Anna.": {
    "path": "u1/b96a4f3ac9",
    "voice": "en-US-AriaNeural",
    "durationMs": 2071,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "My name is Daniel.": {
    "path": "u1/c176d55a9f",
    "voice": "en-US-AriaNeural",
    "durationMs": 2215,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Never stop learning, and use your voice to make a lasting impact.": {
    "path": "u12/6b53e253fc",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Nice to meet you, Alex. I'm Daniel.": {
    "path": "u5/22694b06cd",
    "voice": "en-US-AriaNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Nice to meet you.": {
    "path": "u1/66930bf8a0",
    "voice": "en-US-AriaNeural",
    "durationMs": 1999,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "No problem, I'll email it to you today.": {
    "path": "u5/17bdda55f9",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "No way! I was really looking forward to it.": {
    "path": "u8/3030d40203",
    "voice": "en-US-AriaNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "No way! What happened next?": {
    "path": "u6/2b1b19ea51",
    "voice": "en-US-AndrewNeural",
    "durationMs": 2311,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "No, I'm fine, thanks.": {
    "path": "u4/bd85c21f47",
    "voice": "en-US-AriaNeural",
    "durationMs": 2815,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "No, only a carry-on.": {
    "path": "u3/7928ea00da",
    "voice": "en-US-AriaNeural",
    "durationMs": 2623,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "No, thanks. A quiet room is fine.": {
    "path": "u3/4d4d796ff6",
    "voice": "en-US-AriaNeural",
    "durationMs": 4407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Not only does it save time, but it also improves overall quality.": {
    "path": "u9/ee30a855c7",
    "voice": "en-US-AriaNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Not until the final audit came out did the board grasp the gravity of the situation.": {
    "path": "u11/cc21f7384f",
    "voice": "en-US-AriaNeural",
    "durationMs": 5507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Not yet, but I'm planning to.": {
    "path": "u6/5544939cbc",
    "voice": "en-US-AriaNeural",
    "durationMs": 2839,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Nothing much, I'm just going to relax.": {
    "path": "u6/ae1a290524",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "On the surface it looks promising, yet the underlying assumptions are shaky.": {
    "path": "u11/a800ab7757",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "One-way or round trip?": {
    "path": "u4/6fd9bcfb76",
    "voice": "en-US-GuyNeural",
    "durationMs": 2359,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Our defensibility lies in our exclusive dataset and deep workflow integration.": {
    "path": "u12/b0335ecdc4",
    "voice": "en-US-AriaNeural",
    "durationMs": 5607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Our engineers are on it and it should be resolved shortly.": {
    "path": "u7/9fe9c49082",
    "voice": "en-US-AriaNeural",
    "durationMs": 4007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Our main server went down, so we switched to the backup system.": {
    "path": "u7/cfd8fe1dd0",
    "voice": "en-US-AriaNeural",
    "durationMs": 4607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Our priority is to safeguard the trust of our clients and partners.": {
    "path": "u10/b10d3cb065",
    "voice": "en-US-AriaNeural",
    "durationMs": 4607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Our proprietary technology solves a pervasive problem across emerging markets.": {
    "path": "u12/cb24bdd5e4",
    "voice": "en-US-AriaNeural",
    "durationMs": 5807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Round trip, please.": {
    "path": "u4/6b5a64b04f",
    "voice": "en-US-AriaNeural",
    "durationMs": 2527,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Seldom have I witnessed such a seamless execution of a complex project.": {
    "path": "u11/ab727161d4",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "She always goes the extra mile for her clients.": {
    "path": "u8/5008e1e717",
    "voice": "en-US-AriaNeural",
    "durationMs": 3807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "So, what do you do here?": {
    "path": "u5/5c6782dd20",
    "voice": "en-US-ChristopherNeural",
    "durationMs": 2623,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "So, where are you from?": {
    "path": "u1/f1e4c1f286",
    "voice": "en-US-EricNeural",
    "durationMs": 2479,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Sorry about that, the decision was made at the last minute.": {
    "path": "u7/f7fe75c359",
    "voice": "en-US-AriaNeural",
    "durationMs": 4307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Sorry, could you repeat that last point?": {
    "path": "u5/400bf7d02b",
    "voice": "en-US-AriaNeural",
    "durationMs": 3307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Sorry, we're out of that size.": {
    "path": "u4/7182b7d0fa",
    "voice": "en-US-AriaNeural",
    "durationMs": 2935,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Sure, I'll send it this afternoon.": {
    "path": "u5/562f5dcc90",
    "voice": "en-US-AriaNeural",
    "durationMs": 3007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Sustainable growth requires balancing short-term execution with long-term vision.": {
    "path": "u12/2b76428eb3",
    "voice": "en-US-AriaNeural",
    "durationMs": 5707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Thank you very much.": {
    "path": "u1/44c8ae5a7a",
    "voice": "en-US-AriaNeural",
    "durationMs": 2191,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "That argument overlooks a crucial factor.": {
    "path": "u9/730cb597be",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "That is a bit beyond our current budget.": {
    "path": "u7/215bd179f5",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "That is a valid concern, which is why human oversight remains essential.": {
    "path": "u9/22d5caa316",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "That remark really hit the nail on the head.": {
    "path": "u11/1c55f543d7",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "That was my oversight, and I will keep you in the loop from now on.": {
    "path": "u7/b7eee9858d",
    "voice": "en-US-AriaNeural",
    "durationMs": 4407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "That was the best trip of my life.": {
    "path": "u6/907824eba6",
    "voice": "en-US-AriaNeural",
    "durationMs": 2863,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The agreement is subject to approval by our legal and compliance department.": {
    "path": "u10/2522d022d1",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The air conditioning isn't working.": {
    "path": "u3/16d749c744",
    "voice": "en-US-AriaNeural",
    "durationMs": 2959,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The bottom line is that the new pricing model exceeded expectations.": {
    "path": "u11/5861206fb2",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The deadline is tight, but we can prioritize the main features.": {
    "path": "u7/4efe902b28",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The evidence overwhelmingly suggests that remote work boosts retention.": {
    "path": "u9/965b6f1ce8",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The hardest part of executive leadership is deciding what not to pursue.": {
    "path": "u12/e1ba8d8085",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The next train to Brooklyn is delayed by fifteen minutes.": {
    "path": "u4/b209a998bc",
    "voice": "en-US-AriaNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The pilot data clearly shows higher engagement and lower costs.": {
    "path": "u9/fdf42616d0",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The question is not whether we should adapt, but how fast we can execute.": {
    "path": "u9/12013cea2c",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "The upside far outweighs the initial risk.": {
    "path": "u9/6095d99abd",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Then we had to wait until the next morning.": {
    "path": "u6/3c8fc1fe4f",
    "voice": "en-US-AriaNeural",
    "durationMs": 3107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "There is a compelling case for adopting this approach.": {
    "path": "u9/f4cb915a7a",
    "voice": "en-US-AriaNeural",
    "durationMs": 3807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "There is a fine line between confidence and complacency.": {
    "path": "u11/e66f98145c",
    "voice": "en-US-AriaNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "There seems to be a misunderstanding between our teams.": {
    "path": "u7/1df3177294",
    "voice": "en-US-AriaNeural",
    "durationMs": 3907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "This clause limits our liability in the event of a breach.": {
    "path": "u10/abf04b557c",
    "voice": "en-US-AriaNeural",
    "durationMs": 4307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "This funding round will enable us to scale our international operations.": {
    "path": "u12/e4d63d9d69",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "To be honest, it caught me completely off guard.": {
    "path": "u8/3c1993d3ad",
    "voice": "en-US-AriaNeural",
    "durationMs": 3607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "To put it mildly, their projections leave a lot to be desired.": {
    "path": "u11/b631745f3a",
    "voice": "en-US-AriaNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Today I would like to walk you through our strategic roadmap for the upcoming quarter.": {
    "path": "u10/b27ec8ac2d",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Transparency is paramount when addressing public concerns.": {
    "path": "u10/9575e50e88",
    "voice": "en-US-AriaNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Under no circumstances should quality be sacrificed for the sake of speed.": {
    "path": "u11/fc866e92b7",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We anticipated this shift and already adapted our compliance framework.": {
    "path": "u10/291c5ab2e6",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We are conducting a thorough independent audit to ensure full compliance.": {
    "path": "u10/680366d240",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We are partnering with an established local distributor to reduce exposure.": {
    "path": "u10/38f7875f42",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We are pressed for time—can you give me the gist of the report?": {
    "path": "u11/6b97f02f54",
    "voice": "en-US-MichelleNeural",
    "durationMs": 4007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We are willing to compromise on that point.": {
    "path": "u7/be597bb8d4",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We can extend the deadline by a week if needed.": {
    "path": "u7/73b3cc9a67",
    "voice": "en-US-AriaNeural",
    "durationMs": 3507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We cannot afford to rest on our laurels in such a cutthroat market.": {
    "path": "u11/c1b6c064a4",
    "voice": "en-US-AriaNeural",
    "durationMs": 4507,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We had to call off the event due to the storm.": {
    "path": "u8/e683ad00ec",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We have achieved product-market fit with remarkable capital efficiency.": {
    "path": "u12/dc4a6951d5",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We have found a temporary workaround while we fix the bug.": {
    "path": "u7/d435917e74",
    "voice": "en-US-AriaNeural",
    "durationMs": 4107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We have identified the root cause and are deploying a fix right now.": {
    "path": "u7/adeaf96791",
    "voice": "en-US-AriaNeural",
    "durationMs": 4607,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We might be able to lower the price if you sign a longer contract.": {
    "path": "u7/d014ff2618",
    "voice": "en-US-AriaNeural",
    "durationMs": 4407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We must weigh the potential benefits against the unintended consequences.": {
    "path": "u9/549766c03a",
    "voice": "en-US-AriaNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We need to make sure everyone is on the same page.": {
    "path": "u8/e711b8dc8f",
    "voice": "en-US-AriaNeural",
    "durationMs": 3707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We need to prevent this from happening again.": {
    "path": "u7/d2c0124552",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We reviewed them and proposed a minor amendment regarding licensing rights.": {
    "path": "u10/e9061c77f4",
    "voice": "en-US-AriaNeural",
    "durationMs": 5007,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We stand at the crossroads of a profound technological transformation.": {
    "path": "u12/a82b72c601",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We take full accountability and have already implemented corrective measures.": {
    "path": "u10/4efab9fbbd",
    "voice": "en-US-AriaNeural",
    "durationMs": 5207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "We will roll out the expansion in phases with strict financial milestones.": {
    "path": "u10/378d356c6f",
    "voice": "en-US-AriaNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Well done, please.": {
    "path": "u2/dd9f49b277",
    "voice": "en-US-AriaNeural",
    "durationMs": 2359,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Well, in the end everything worked out.": {
    "path": "u6/20a27b41d8",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What are you doing this weekend?": {
    "path": "u6/1c4ed175c1",
    "voice": "en-US-AriaNeural",
    "durationMs": 2503,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What differentiates our business model is its high operating leverage and network effects.": {
    "path": "u12/979e791bd5",
    "voice": "en-US-AriaNeural",
    "durationMs": 5807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What do you do for a living?": {
    "path": "u1/c47e0701fb",
    "voice": "en-US-AriaNeural",
    "durationMs": 2311,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What do you think about the new proposal?": {
    "path": "u5/3d9f114454",
    "voice": "en-US-MichelleNeural",
    "durationMs": 2575,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What makes you so confident that this strategy will outperform the current one?": {
    "path": "u9/c05b215434",
    "voice": "en-US-GuyNeural",
    "durationMs": 4807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What prevents an incumbent tech giant from replicating your solution overnight?": {
    "path": "u12/4d3daf8b95",
    "voice": "en-US-ChristopherNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What time is check-out?": {
    "path": "u3/29d4979fad",
    "voice": "en-US-AriaNeural",
    "durationMs": 2311,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "What's the purpose of your visit?": {
    "path": "u3/a6f1a17042",
    "voice": "en-US-EricNeural",
    "durationMs": 2455,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "When all is said and done, consistency is what sets great leaders apart.": {
    "path": "u11/5103e9383e",
    "voice": "en-US-AriaNeural",
    "durationMs": 5107,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "When I was a kid, I lived near the beach.": {
    "path": "u6/b5bddb64e6",
    "voice": "en-US-AriaNeural",
    "durationMs": 3307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Where are you from?": {
    "path": "u1/504f28f874",
    "voice": "en-US-AriaNeural",
    "durationMs": 1975,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Which bus goes downtown?": {
    "path": "u4/02901af49c",
    "voice": "en-US-AriaNeural",
    "durationMs": 2551,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "While that may be true in theory, in practice the results vary widely.": {
    "path": "u9/717edf66eb",
    "voice": "en-US-AriaNeural",
    "durationMs": 4907,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Why should we allocate resources to this initiative right now?": {
    "path": "u9/7f4012c471",
    "voice": "en-US-GuyNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Why was I not informed about this change earlier?": {
    "path": "u7/3c70209a31",
    "voice": "en-US-GuyNeural",
    "durationMs": 3707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "With all due respect, that assumption seems somewhat optimistic.": {
    "path": "u11/650340d40f",
    "voice": "en-US-AriaNeural",
    "durationMs": 4707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Would you like a bag for that?": {
    "path": "u4/6973231781",
    "voice": "en-US-GuyNeural",
    "durationMs": 2407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Would you like a room with a view?": {
    "path": "u3/2c7f954541",
    "voice": "en-US-ChristopherNeural",
    "durationMs": 2359,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Would you like anything to drink?": {
    "path": "u2/d3b16f511f",
    "voice": "en-US-AriaNeural",
    "durationMs": 2551,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Wow, how did you feel?": {
    "path": "u6/5401d4b079",
    "voice": "en-US-AndrewNeural",
    "durationMs": 1879,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yeah, right now everything is still up in the air.": {
    "path": "u8/e493b5f174",
    "voice": "en-US-AriaNeural",
    "durationMs": 3807,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, a little.": {
    "path": "u1/6e401dc5cb",
    "voice": "en-US-AriaNeural",
    "durationMs": 2095,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, but we need to clarify that pre-existing assets remain our sole property.": {
    "path": "u10/23fdcac0ba",
    "voice": "en-US-AriaNeural",
    "durationMs": 5707,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, do you have this in a medium?": {
    "path": "u4/343a112529",
    "voice": "en-US-AriaNeural",
    "durationMs": 2935,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, I speak English.": {
    "path": "u1/f627f7774d",
    "voice": "en-US-AriaNeural",
    "durationMs": 2647,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, I went through them this morning and everything looks solid.": {
    "path": "u8/a3d6222181",
    "voice": "en-US-AriaNeural",
    "durationMs": 4307,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, I went to Portugal last year.": {
    "path": "u6/9d2b527cb1",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, I'll have the chicken salad.": {
    "path": "u2/74254c00fa",
    "voice": "en-US-AriaNeural",
    "durationMs": 2983,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, I'm looking for the museum.": {
    "path": "u4/4a982187f3",
    "voice": "en-US-AriaNeural",
    "durationMs": 2863,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, just one suitcase.": {
    "path": "u3/7aff354aed",
    "voice": "en-US-AriaNeural",
    "durationMs": 2935,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, please.": {
    "path": "u4/a42e2c52ca",
    "voice": "en-US-AriaNeural",
    "durationMs": 2143,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, that would be great!": {
    "path": "u3/8fd505f5de",
    "voice": "en-US-AriaNeural",
    "durationMs": 2551,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Yes, where's the nearest subway station?": {
    "path": "u4/0c98a1b40f",
    "voice": "en-US-AriaNeural",
    "durationMs": 3407,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "You'll never guess what happened to me yesterday.": {
    "path": "u6/a27e310e3c",
    "voice": "en-US-AriaNeural",
    "durationMs": 3207,
    "codecs": [
      "opus",
      "mp3"
    ]
  },
  "Your voice has the power to open doors anywhere in the world.": {
    "path": "u12/631cce71a6",
    "voice": "en-US-AriaNeural",
    "durationMs": 4207,
    "codecs": [
      "opus",
      "mp3"
    ]
  }
}
