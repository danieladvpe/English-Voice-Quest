import { beforeEach, describe, expect, it } from 'vitest'
import {
  MAX_HEARTS,
  SRS_INTERVALS_DAYS,
  gameActions,
  getAllMistakes,
  getDueMistakes,
  msToNextHeart,
  sanitizeFamilyStore,
  sanitizeGameState,
} from '../useGameStore'

const DAY_MS = 24 * 60 * 60 * 1000

// Mock simples de localStorage para ambiente Node do Vitest
function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(key: string) {
      return map.get(key) ?? null
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null
    },
    removeItem(key: string) {
      map.delete(key)
    },
    setItem(key: string, value: string) {
      map.set(key, value)
    },
  }
}

describe('useGameStore — sanitização de localStorage e SRS', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    })
    gameActions._reloadFromStorage()
  })

  it('sanitiza campos corrompidos/NaN no GameState sem produzir NaN', () => {
    const now = 1_700_000_000_000
    const clean = sanitizeGameState(
      {
        xp: 'abc',
        streak: -10,
        longestStreak: Number.NaN,
        lastActiveDate: '20-12-2026', // formato inválido
        hearts: null,
        lastHeartUpdate: 'invalido',
        lessons: {
          'u1-l1': { timesCompleted: -3, bestXp: Number.POSITIVE_INFINITY, lastCompletedAt: '' },
          badEntry: 'not-an-object',
        },
        mistakes: {
          'u1-l1-e2': { exerciseId: 'u1-l1-e2', lessonId: 'u1-l1', count: -1, stage: 99, nextReviewAt: Number.NaN },
        },
      },
      now,
    )

    expect(clean.xp).toBe(0)
    expect(clean.streak).toBe(0)
    expect(clean.longestStreak).toBe(0)
    expect(clean.lastActiveDate).toBeNull()
    expect(clean.hearts).toBe(MAX_HEARTS)
    expect(clean.lastHeartUpdate).toBe(now)
    expect(Number.isNaN(msToNextHeart(clean))).toBe(false)

    expect(clean.lessons['u1-l1'].timesCompleted).toBe(1)
    expect(clean.lessons['u1-l1'].bestXp).toBe(0)
    expect(clean.lessons.badEntry).toBeUndefined()

    expect(clean.mistakes['u1-l1-e2'].count).toBe(1)
    expect(clean.mistakes['u1-l1-e2'].stage).toBe(SRS_INTERVALS_DAYS.length - 1)
    expect(Number.isFinite(clean.mistakes['u1-l1-e2'].nextReviewAt)).toBe(true)
  })

  it('deduplica IDs de perfil e corrige activeProfileId inválido em sanitizeFamilyStore', () => {
    const sanitized = sanitizeFamilyStore({
      activeProfileId: 'nao-existe',
      profiles: [
        { id: 'p1', name: 'Daniel', avatar: '🦁', xp: 50, hearts: 999 },
        { id: 'p1', name: 'Duplicado', avatar: '🦊', xp: 999 },
        { id: 'p2', name: '  ', avatar: '', xp: -5, hearts: -2 },
      ],
    })

    expect(sanitized).not.toBeNull()
    expect(sanitized!.profiles).toHaveLength(2)
    expect(sanitized!.activeProfileId).toBe('p1')
    expect(sanitized!.profiles[0].hearts).toBe(MAX_HEARTS)
    expect(sanitized!.profiles[1].name).toBe('Jogador 2')
    expect(sanitized!.profiles[1].xp).toBe(0)
    expect(sanitized!.profiles[1].hearts).toBe(0)
  })

  it('migra dados legados de speakquest:v1 e resiste a JSON corrompido', () => {
    localStorage.clear()
    localStorage.setItem('speakquest:v1', JSON.stringify({ xp: 120, streak: 2, hearts: 3 }))
    gameActions._reloadFromStorage()

    const saved = JSON.parse(localStorage.getItem('speakquest:family:v1')!)
    expect(saved.profiles[0].xp).toBe(120)
    expect(saved.profiles[0].hearts).toBe(3)

    // JSON corrompido não quebra o store
    localStorage.setItem('speakquest:family:v1', '{json-quebrado')
    expect(() => gameActions._reloadFromStorage()).not.toThrow()
  })

  it('gerencia o ciclo completo de SRS (1d -> 3d -> 7d -> 14d -> graduado) e recarga de vidas', () => {
    const t0 = 1_700_000_000_000
    gameActions.loseHeart()
    gameActions.loseHeart()
    gameActions.recordMistake('u1-l1-e2', 'u1-l1', t0)

    const readProfile = () => JSON.parse(localStorage.getItem('speakquest:family:v1')!).profiles[0]

    // Estágio 0: agendado para +1 dia
    let p = readProfile()
    expect(p.hearts).toBe(MAX_HEARTS - 2)
    expect(p.mistakes['u1-l1-e2'].stage).toBe(0)
    expect(p.mistakes['u1-l1-e2'].count).toBe(1)
    expect(p.mistakes['u1-l1-e2'].nextReviewAt).toBe(t0 + 1 * DAY_MS)
    expect(getDueMistakes(p, t0 + 1000)).toHaveLength(0)
    expect(getDueMistakes(p, t0 + 1 * DAY_MS)).toHaveLength(1)
    expect(getAllMistakes(p)).toHaveLength(1)

    // Avança para estágio 1 (+3 dias)
    const t1 = t0 + 1 * DAY_MS
    gameActions.resolveMistake('u1-l1-e2', t1)
    p = readProfile()
    expect(p.mistakes['u1-l1-e2'].stage).toBe(1)
    expect(p.mistakes['u1-l1-e2'].nextReviewAt).toBe(t1 + 3 * DAY_MS)

    // Avança para estágio 2 (+7 dias)
    const t2 = t1 + 3 * DAY_MS
    gameActions.resolveMistake('u1-l1-e2', t2)
    p = readProfile()
    expect(p.mistakes['u1-l1-e2'].stage).toBe(2)
    expect(p.mistakes['u1-l1-e2'].nextReviewAt).toBe(t2 + 7 * DAY_MS)

    // Avança para estágio 3 (+14 dias)
    const t3 = t2 + 7 * DAY_MS
    gameActions.resolveMistake('u1-l1-e2', t3)
    p = readProfile()
    expect(p.mistakes['u1-l1-e2'].stage).toBe(3)
    expect(p.mistakes['u1-l1-e2'].nextReviewAt).toBe(t3 + 14 * DAY_MS)

    // Concluir estágio 3 gradua (remove) o erro da fila
    const t4 = t3 + 14 * DAY_MS
    gameActions.resolveMistake('u1-l1-e2', t4)
    p = readProfile()
    expect(p.mistakes['u1-l1-e2']).toBeUndefined()

    // Concluir revisão recarrega vidas e soma XP
    gameActions.completeReviewSession(15, true)
    p = readProfile()
    expect(p.hearts).toBe(MAX_HEARTS)
    expect(p.xp).toBe(15)
    expect(p.streak).toBe(1)
  })
})
