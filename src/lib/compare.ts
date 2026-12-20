import type { RoleplayExercise } from '../types'

// =====================================================================
// Comparação fonética/semântica de fala x frase-alvo
// (contrações, hífens, números 0–100, homófonos, Levenshtein ≤ 1 e LCS)
// =====================================================================

const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "it's": 'it is',
  "that's": 'that is',
  "what's": 'what is',
  "where's": 'where is',
  "who's": 'who is',
  "here's": 'here is',
  "there's": 'there is',
  "he's": 'he is',
  "she's": 'she is',
  "let's": 'let us',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "won't": 'will not',
  "wouldn't": 'would not',
  "couldn't": 'could not',
  "shouldn't": 'should not',
  "can't": 'can not',
  cannot: 'can not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "hadn't": 'had not',
  "i'd": 'i would',
  "you'd": 'you would',
  "we'd": 'we would',
  "they'd": 'they would',
  "i'll": 'i will',
  "you'll": 'you will',
  "we'll": 'we will',
  "they'll": 'they will',
  "he'll": 'he will',
  "she'll": 'she will',
  "it'll": 'it will',
  "that'll": 'that will',
  "i've": 'i have',
  "you've": 'you have',
  "we've": 'we have',
  "they've": 'they have',
}

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
]

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

const ORDINAL_DIGITS: Record<string, string> = {
  '1st': 'first',
  '2nd': 'second',
  '3rd': 'third',
  '4th': 'fourth',
  '5th': 'fifth',
  '6th': 'sixth',
  '7th': 'seventh',
  '8th': 'eighth',
  '9th': 'ninth',
  '10th': 'tenth',
}

/** Converte inteiros de 0 a 100 em palavras em inglês (ex.: 42 -> ['forty', 'two']). */
export function numberToWords(n: number): string[] {
  if (!Number.isInteger(n) || n < 0 || n > 100) return [String(n)]
  if (n < 20) return [ONES[n]]
  if (n === 100) return ['one', 'hundred']
  const ten = Math.floor(n / 10)
  const rem = n % 10
  return rem === 0 ? [TENS[ten]] : [TENS[ten], ONES[rem]]
}

/** Grupos de homófonos comuns em transcrição STT (usados apenas na comparação de fala). */
const HOMOPHONE_GROUPS: string[][] = [
  ['to', 'too', 'two'],
  ['there', 'their'],
  ['your', 'youre'],
  ['for', 'four'],
  ['here', 'hear'],
  ['know', 'no'],
  ['right', 'write'],
  ['see', 'sea'],
  ['meet', 'meat'],
  ['buy', 'by', 'bye'],
  ['one', 'won'],
  ['wait', 'weight'],
  ['week', 'weak'],
  ['break', 'brake'],
  ['weather', 'whether'],
  ['hour', 'our'],
  ['peace', 'piece'],
  ['would', 'wood'],
  ['mail', 'male'],
  ['check', 'cheque'],
  ['aloud', 'allowed'],
  ['where', 'wear'],
  ['new', 'knew'],
  ['son', 'sun'],
  ['threw', 'through'],
  ['whole', 'hole'],
  ['plain', 'plane'],
  ['pair', 'pear'],
  ['ate', 'eight'],
  ['hi', 'high'],
]

const HOMOPHONE_MAP = new Map<string, number>()
HOMOPHONE_GROUPS.forEach((group, groupId) => {
  for (const word of group) HOMOPHONE_MAP.set(word, groupId)
})

/** Distância de edição de Levenshtein entre duas strings. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  const curr = new Array<number>(b.length + 1)
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]
  }
  return prev[b.length]
}

/** Verifica se dois tokens normalizados equivalem em fala (exato, homófono ou Levenshtein ≤ 1 para ≥ 6 letras). */
export function tokensMatch(targetToken: string, spokenToken: string): boolean {
  if (targetToken === spokenToken) return true
  const gA = HOMOPHONE_MAP.get(targetToken)
  if (gA !== undefined && gA === HOMOPHONE_MAP.get(spokenToken)) return true
  if (targetToken.length >= 6 && spokenToken.length >= 6 && Math.abs(targetToken.length - spokenToken.length) <= 1) {
    return levenshtein(targetToken, spokenToken) <= 1
  }
  return false
}

/** Normaliza uma palavra: minúsculas, sem pontuação, apóstrofos unificados. */
export function normalizeWord(w: string): string {
  return w
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9']/g, '')
}

/** Tokeniza texto: normaliza hífens para espaço, expande contrações e converte dígitos 0–100 em palavras. */
export function tokenize(text: string): string[] {
  return text
    .replace(/[-–—/]/g, ' ')
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean)
    .flatMap((w) => {
      if (CONTRACTIONS[w]) return CONTRACTIONS[w].split(' ')
      if (ORDINAL_DIGITS[w]) return [ORDINAL_DIGITS[w]]
      if (/^\d+$/.test(w)) {
        const n = Number(w)
        if (n >= 0 && n <= 100) return numberToWords(n)
      }
      return [w]
    })
}

export interface WordResult {
  /** Palavra como aparece na frase-alvo (com pontuação). */
  display: string
  correct: boolean
}

/**
 * Compara a frase-alvo com o que foi reconhecido (ou digitado).
 * Retorna cada palavra exibível da frase-alvo marcada como correta/incorreta + score (0..1).
 */
export function compareSpeech(target: string, spoken: string): { words: WordResult[]; score: number } {
  const displayWords = target.split(/\s+/).filter(Boolean)
  // Cada palavra exibida pode virar 1+ tokens (ex.: "I'm" -> "i","am"; "short-term" -> "short","term")
  const tokenOwners: number[] = []
  const targetTokens: string[] = []
  displayWords.forEach((dw, i) => {
    tokenize(dw).forEach((t) => {
      targetTokens.push(t)
      tokenOwners.push(i)
    })
  })
  const spokenTokens = tokenize(spoken)

  // LCS com equivalência fonética/homófona e Levenshtein ≤ 1 para palavras longas
  const n = targetTokens.length
  const m = spokenTokens.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = tokensMatch(targetTokens[i], spokenTokens[j])
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const matched = new Array<boolean>(n).fill(false)
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (tokensMatch(targetTokens[i], spokenTokens[j])) {
      matched[i] = true
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }

  // Uma palavra exibida é correta se todos os seus tokens foram encontrados
  const words: WordResult[] = displayWords.map((display, idx) => {
    const owned = tokenOwners.map((o, k) => (o === idx ? k : -1)).filter((k) => k >= 0)
    return { display, correct: owned.length > 0 && owned.every((k) => matched[k]) }
  })
  const score = n === 0 ? 0 : matched.filter(Boolean).length / n
  return { words, score }
}

/** Similaridade (0..1) entre duas frases, usada no Roleplay. */
export function similarity(a: string, b: string): number {
  return compareSpeech(a, b).score
}

/** Compara duas frases ignorando pontuação/caixa/hífens (modo "montar frase" — exige igualdade exata de tokens). */
export function sameSentence(a: string, b: string): boolean {
  return tokenize(a).join(' ') === tokenize(b).join(' ')
}

// =====================================================================
// Avaliação contextual e personalização do Roleplay
// =====================================================================

const GENERIC_PROFILE_NAMES = new Set(['jogador 1', 'familiar', ''])

const GENERIC_COURTESY_KEYWORDS = new Set([
  'yes',
  'no',
  'please',
  'thanks',
  'thank',
  'sure',
  'okay',
  'ok',
  'fine',
  'good',
  'great',
  'was',
  'with',
  'just',
  'only',
  'one',
  'it',
  'is',
  'not',
  'for',
  'at',
  'the',
  'a',
  'an',
  'i',
  'am',
])

const CONTEXT_FRAMING_TOKENS = new Set([
  'i',
  'my',
  'we',
  'our',
  'it',
  'this',
  'that',
  'yes',
  'no',
  'please',
  'thanks',
  'thank',
  'would',
  'could',
  'can',
  'will',
  'am',
  'is',
  'are',
  'was',
  'have',
  'like',
  'want',
  'need',
  'think',
  'believe',
  'agree',
  'prefer',
  'from',
  'at',
  'in',
  'on',
  'for',
  'to',
  'about',
  'because',
])

const COMPOUND_KEYWORD_ALIASES: Record<string, string> = {
  carryon: 'carry on',
  oneway: 'one way',
}

/** Personaliza sugestões do Roleplay substituindo o nome placeholder pelo nome do perfil familiar ativo. */
export function personalizeRoleplaySuggestions(
  suggestions: RoleplayExercise['suggestedResponses'],
  profileName?: string,
): RoleplayExercise['suggestedResponses'] {
  const clean = profileName?.trim() ?? ''
  if (!clean || GENERIC_PROFILE_NAMES.has(clean.toLowerCase())) return suggestions
  const firstName = clean.split(/\s+/)[0]
  return suggestions.map((s) => ({
    text: s.text.replace(/\bDaniel\b/g, firstName),
    translation: s.translation.replace(/\bDaniel\b/g, firstName),
  }))
}

function phraseMatchesTokens(phraseTokens: string[], spokenTokens: string[]): boolean {
  if (phraseTokens.length === 0 || spokenTokens.length < phraseTokens.length) return false
  for (let start = 0; start <= spokenTokens.length - phraseTokens.length; start++) {
    let allMatch = true
    for (let k = 0; k < phraseTokens.length; k++) {
      if (!tokensMatch(phraseTokens[k], spokenTokens[start + k])) {
        allMatch = false
        break
      }
    }
    if (allMatch) return true
  }
  return false
}

export interface RoleplayEvaluation {
  ok: boolean
  score: number
  matchedKeywords: string[]
  hint?: string
}

const ROLEPLAY_SIMILARITY_PASS = 0.55

/**
 * Avalia uma resposta de Roleplay com coerência contextual:
 *  - Aprova por alta similaridade com sugestões (incluindo versão personalizada com nome do perfil);
 *  - Rejeita combinações desconexas com apenas 1 keyword genérica (ex.: "banana yes");
 *  - Aprova respostas naturais livres quando contêm termos específicos do domínio + estrutura de frase;
 *  - Devolve uma dica pedagógica específica quando reprova.
 */
export function evaluateRoleplay(
  exercise: RoleplayExercise,
  spoken: string,
  profileName?: string,
): RoleplayEvaluation {
  const personalized = personalizeRoleplaySuggestions(exercise.suggestedResponses, profileName)
  const allSuggestions = [...personalized, ...exercise.suggestedResponses]
  const bestScore = Math.max(0, ...allSuggestions.map((r) => similarity(r.text, spoken)))

  const spokenTokens = tokenize(spoken)
  const wordCount = spokenTokens.length

  const matchedSpecific: string[] = []
  const matchedGeneric: string[] = []

  for (const rawKw of exercise.keywords) {
    const expanded = COMPOUND_KEYWORD_ALIASES[rawKw.toLowerCase()] ?? rawKw
    const kwTokens = tokenize(expanded)
    if (phraseMatchesTokens(kwTokens, spokenTokens)) {
      const isGenericOnly = kwTokens.every((t) => GENERIC_COURTESY_KEYWORDS.has(t))
      if (isGenericOnly) matchedGeneric.push(rawKw)
      else matchedSpecific.push(rawKw)
    }
  }

  const matchedKeywords = [...matchedSpecific, ...matchedGeneric]
  const minSuggestedWords = Math.min(...allSuggestions.map((s) => tokenize(s.text).length))
  const hasFraming = spokenTokens.some((t) => CONTEXT_FRAMING_TOKENS.has(t))

  // 1) Alta similaridade com uma resposta sugerida
  let ok = bestScore >= ROLEPLAY_SIMILARITY_PASS

  // 2) Resposta livre coerente com o contexto
  if (!ok && wordCount >= 2) {
    if (matchedSpecific.length >= 2) {
      ok = true
    } else if (matchedSpecific.length === 1) {
      // 1 termo específico do domínio + estrutura de frase natural (ou >= 2 palavras em respostas curtas)
      ok = (wordCount >= 3 && (hasFraming || matchedGeneric.length >= 1)) || (minSuggestedWords <= 4 && (hasFraming || matchedGeneric.length >= 1))
    } else if (matchedGeneric.length >= 2 && minSuggestedWords <= 4 && wordCount <= 5) {
      // Turnos curtos de cortesia (ex.: "Yes, please", "No, thanks, I'm fine")
      ok = bestScore >= 0.35
    }
  }

  if (ok) {
    return { ok: true, score: bestScore, matchedKeywords }
  }

  // Monta dica específica ao erro
  const example = personalized[0]?.text ?? exercise.suggestedResponses[0]?.text ?? ''
  const usefulTerms = exercise.keywords
    .filter((k) => !tokenize(k).every((t) => GENERIC_COURTESY_KEYWORDS.has(t)))
    .slice(0, 3)
  const fallbackTerms = exercise.keywords.slice(0, 3)
  const suggestedTerms = (usefulTerms.length > 0 ? usefulTerms : fallbackTerms).map((k) => `“${k}”`).join(', ')

  let hint: string
  if (wordCount <= 1) {
    hint = `Tente formar uma frase completa em inglês — por exemplo: “${example}”.`
  } else if (matchedGeneric.length > 0 && matchedSpecific.length === 0) {
    hint = `Boa cortesia, mas faltou o assunto da pergunta! Tente incluir ${suggestedTerms} — ex.: “${example}”.`
  } else if (bestScore >= 0.25 || matchedSpecific.length > 0) {
    hint = `Quase lá! Complete a ideia usando algo como: “${example}”.`
  } else {
    hint = `Responda a “${exercise.questionTranslation}” usando termos como ${suggestedTerms} — ex.: “${example}”.`
  }

  return { ok: false, score: bestScore, matchedKeywords, hint }
}
