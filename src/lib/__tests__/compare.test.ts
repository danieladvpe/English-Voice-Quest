import { describe, expect, it } from 'vitest'
import {
  compareSpeech,
  evaluateRoleplay,
  levenshtein,
  numberToWords,
  personalizeRoleplaySuggestions,
  sameSentence,
  tokenize,
  tokensMatch,
} from '../compare'
import type { RoleplayExercise } from '../../types'

describe('compare.ts — normalização fonética e semântica', () => {
  it('expande todas as contrações adicionadas (i’ve, isn’t, let’s, we’ve, where’s, you’ll, won’t, didn’t, wouldn’t, couldn’t)', () => {
    const pairs: [string, string][] = [
      ["I've never been there", 'I have never been there'],
      ["The air conditioning isn't working.", 'The air conditioning is not working'],
      ["Let's get started.", 'Let us get started'],
      ["We've finished the report.", 'We have finished the report'],
      ["Where's the nearest station?", 'Where is the nearest station'],
      ["You'll love this city.", 'You will love this city'],
      ["I won't be late.", 'I will not be late'],
      ["She didn't see the message.", 'She did not see the message'],
      ["I wouldn't miss it.", 'I would not miss it'],
      ["I couldn't find the keys.", 'I could not find the keys'],
    ]

    for (const [contracted, expanded] of pairs) {
      expect(compareSpeech(contracted, expanded).score).toBe(1)
      expect(compareSpeech(expanded, contracted).score).toBe(1)
    }
  })

  it('normaliza hífens para espaço antes de tokenizar', () => {
    expect(tokenize('short-term')).toEqual(['short', 'term'])
    expect(tokenize('What time is check-out?')).toEqual(['what', 'time', 'is', 'check', 'out'])
    const res = compareSpeech(
      'Sustainable growth requires balancing short-term execution with long-term vision.',
      'Sustainable growth requires balancing short term execution with long term vision',
    )
    expect(res.score).toBe(1)
    expect(res.words.every((w) => w.correct)).toBe(true)
    expect(sameSentence('What time is check-out?', 'What time is check-out')).toBe(true)
  })

  it('converte dígitos 0–100 para palavras em inglês', () => {
    expect(numberToWords(0)).toEqual(['zero'])
    expect(numberToWords(12)).toEqual(['twelve'])
    expect(numberToWords(20)).toEqual(['twenty'])
    expect(numberToWords(42)).toEqual(['forty', 'two'])
    expect(numberToWords(100)).toEqual(['one', 'hundred'])

    expect(compareSpeech('Boarding begins at gate twelve in twenty minutes.', 'Boarding begins at gate 12 in 20 minutes').score).toBe(1)
    expect(compareSpeech('It is forty-two dollars.', 'It is 42 dollars').score).toBe(1)
    expect(compareSpeech('It was one of the best days.', 'It was 1 of the best days').score).toBe(1)
  })

  it('aceita homófonos comuns e Levenshtein <= 1 apenas para palavras longas (>= 6 letras)', () => {
    expect(tokensMatch('to', 'too')).toBe(true)
    expect(tokensMatch('there', 'their')).toBe(true)
    expect(tokensMatch('hour', 'our')).toBe(true)

    expect(levenshtein('cappuccino', 'capuccino')).toBe(1)
    expect(tokensMatch('cappuccino', 'capuccino')).toBe(true)
    expect(tokensMatch('reservation', 'reservations')).toBe(true)

    // Palavras curtas (< 6 letras) não devem aceitar Levenshtein 1
    expect(tokensMatch('cat', 'car')).toBe(false)
    expect(tokensMatch('big', 'bag')).toBe(false)
    expect(tokensMatch('train', 'brain')).toBe(false)

    // Palavra longa com distância >= 2 também não passa
    expect(tokensMatch('cappuccino', 'capucino')).toBe(false)
  })
})

describe('evaluateRoleplay e personalizeRoleplaySuggestions', () => {
  const sampleExercise: RoleplayExercise = {
    id: 'u1-l1-e4',
    type: 'roleplay',
    scene: 'Primeiro dia em um curso.',
    character: { name: 'Emma', emoji: '👩🏼' },
    question: "Hi! I'm Emma. What's your name?",
    questionTranslation: 'Oi! Eu sou a Emma. Qual é o seu nome?',
    suggestedResponses: [
      { text: 'My name is Daniel.', translation: 'Meu nome é Daniel.' },
      { text: "I'm Daniel, nice to meet you.", translation: 'Sou o Daniel, prazer.' },
    ],
    keywords: ['name', "i'm", 'i am', 'nice to meet'],
  }

  const officeExercise: RoleplayExercise = {
    id: 'u5-l1-e2',
    type: 'roleplay',
    scene: 'Primeiro café com um colega novo.',
    character: { name: 'Raj', emoji: '👨🏾‍💼' },
    question: 'So, what do you do here?',
    questionTranslation: 'E aí, o que você faz aqui?',
    suggestedResponses: [
      { text: "I'm a software developer on the mobile team.", translation: 'Sou desenvolvedor no time de mobile.' },
      { text: 'I work in sales. I just started last week.', translation: 'Trabalho em vendas. Comecei semana passada.' },
    ],
    keywords: ['work', 'developer', 'manager', 'team', 'sales', 'marketing', 'engineer', 'designer', 'analyst', 'started', 'in charge'],
  }

  const bagExercise: RoleplayExercise = {
    id: 'u4-l3-e5',
    type: 'roleplay',
    scene: 'No caixa, pagando a compra.',
    character: { name: 'Leo', emoji: '🧑🏽' },
    question: 'Would you like a bag for that?',
    questionTranslation: 'Vai querer uma sacola?',
    suggestedResponses: [
      { text: "No, I'm fine, thanks.", translation: 'Não precisa, obrigado.' },
      { text: 'Yes, please.', translation: 'Sim, por favor.' },
    ],
    keywords: ['yes', 'no', 'please', 'thanks', 'fine', 'okay', 'sure'],
  }

  it('personaliza sugestões com o nome do perfil ativo (e preserva padrão em nomes genéricos)', () => {
    const personalized = personalizeRoleplaySuggestions(sampleExercise.suggestedResponses, 'Maria Clara')
    expect(personalized[0].text).toBe('My name is Maria.')
    expect(personalized[1].translation).toContain('Maria')

    const generic = personalizeRoleplaySuggestions(sampleExercise.suggestedResponses, 'Jogador 1')
    expect(generic[0].text).toBe('My name is Daniel.')
  })

  it('rejeita frases desconexas com apenas 1 keyword genérica e retorna dica específica', () => {
    const res1 = evaluateRoleplay(bagExercise, 'banana yes')
    expect(res1.ok).toBe(false)
    expect(res1.hint).toBeTruthy()

    const res2 = evaluateRoleplay(officeExercise, 'hello please')
    expect(res2.ok).toBe(false)
    expect(res2.hint).toContain('O que você faz aqui'.toLowerCase().slice(0, 0)) // possui dica contextual
    expect(res2.hint).toContain('E aí, o que você faz aqui?')
  })

  it('aprova respostas naturais coerentes e sugestões personalizadas', () => {
    expect(evaluateRoleplay(sampleExercise, 'My name is Maria', 'Maria').ok).toBe(true)
    expect(evaluateRoleplay(officeExercise, 'I work as a senior engineer on the backend team').ok).toBe(true)
    expect(evaluateRoleplay(bagExercise, 'Yes, please.').ok).toBe(true)
    expect(evaluateRoleplay(bagExercise, "No, I'm fine, thanks.").ok).toBe(true)
  })
})
