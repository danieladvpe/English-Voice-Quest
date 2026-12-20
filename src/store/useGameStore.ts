import { useSyncExternalStore } from 'react'
import { ALL_LESSON_METAS } from '../data/unitsMeta'

// =====================================================================
// Store de gamificação persistido em localStorage com suporte a
// Múltiplos Perfis Familiares e Revisão Espaçada (SRS) de erros
// =====================================================================

const LEGACY_STORAGE_KEY = 'speakquest:v1'
const FAMILY_STORAGE_KEY = 'speakquest:family:v1'
export const MAX_HEARTS = 5
/** Regeneração passiva: +1 coração a cada 30 minutos. */
const HEART_REGEN_MS = 30 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Intervalos de Repetição Espaçada (SRS) em dias: 1d → 3d → 7d → 14d → graduado. */
export const SRS_INTERVALS_DAYS = [1, 3, 7, 14] as const

export const FAMILY_AVATARS = ['🦁', '🦊', '🐼', '🦉', '🐯', '🦄', '🐸', '🐧', '🐨', '🚀', '👑', '⚡'] as const

export interface LessonProgress {
  timesCompleted: number
  bestXp: number
  lastCompletedAt: string
}

export interface MistakeRecord {
  exerciseId: string
  lessonId: string
  /** Quantidade acumulada de erros neste exercício. */
  count: number
  /** Estágio SRS atual (0 = 1d, 1 = 3d, 2 = 7d, 3 = 14d). */
  stage: number
  /** Timestamp (ms) da próxima revisão agendada. */
  nextReviewAt: number
  lastMissedAt: string
}

export interface GameState {
  xp: number
  streak: number
  longestStreak: number
  /** Data local (YYYY-MM-DD) da última lição concluída. */
  lastActiveDate: string | null
  hearts: number
  lastHeartUpdate: number
  lessons: Record<string, LessonProgress>
  /** Banco de erros para Repetição Espaçada (SRS). */
  mistakes: Record<string, MistakeRecord>
}

export interface FamilyProfile extends GameState {
  id: string
  name: string
  avatar: string
  createdAt: string
}

export interface FamilyStoreState {
  activeProfileId: string
  profiles: FamilyProfile[]
}

const initialGameState: GameState = {
  xp: 0,
  streak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  hearts: MAX_HEARTS,
  lastHeartUpdate: Date.now(),
  lessons: {},
  mistakes: {},
}

// ---------- helpers de data ----------
function localDate(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
function yesterday(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return localDate(d)
}

function makeId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

// ---------- sanitização de persistência (evita NaN e estados inválidos) ----------
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function toNonNegInt(v: unknown, fallback = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback
  return Math.max(0, Math.floor(v))
}

function sanitizeHearts(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return MAX_HEARTS
  return Math.min(MAX_HEARTS, Math.max(0, Math.floor(v)))
}

function sanitizeTimestamp(v: unknown, now: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > now) return now
  return Math.floor(v)
}

function sanitizeFutureOrPastTimestamp(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return fallback
  return Math.floor(v)
}

function sanitizeDate(v: unknown): string | null {
  return typeof v === 'string' && DATE_RE.test(v) ? v : null
}

function sanitizeLessons(raw: unknown): Record<string, LessonProgress> {
  if (!isRecord(raw)) return {}
  const clean: Record<string, LessonProgress> = {}
  for (const [lessonId, entry] of Object.entries(raw)) {
    if (!lessonId || !isRecord(entry)) continue
    clean[lessonId] = {
      timesCompleted: Math.max(1, toNonNegInt(entry.timesCompleted, 1)),
      bestXp: toNonNegInt(entry.bestXp, 0),
      lastCompletedAt:
        typeof entry.lastCompletedAt === 'string' && entry.lastCompletedAt ? entry.lastCompletedAt : new Date().toISOString(),
    }
  }
  return clean
}

function sanitizeMistakes(raw: unknown, now: number): Record<string, MistakeRecord> {
  if (!isRecord(raw)) return {}
  const clean: Record<string, MistakeRecord> = {}
  const maxStage = SRS_INTERVALS_DAYS.length - 1
  for (const [key, entry] of Object.entries(raw)) {
    if (!key || !isRecord(entry)) continue
    const exerciseId = typeof entry.exerciseId === 'string' && entry.exerciseId.trim() ? entry.exerciseId.trim() : key
    const lessonId = typeof entry.lessonId === 'string' && entry.lessonId.trim() ? entry.lessonId.trim() : ''
    const stage = Math.min(maxStage, toNonNegInt(entry.stage, 0))
    const defaultNext = now + SRS_INTERVALS_DAYS[stage] * DAY_MS
    clean[exerciseId] = {
      exerciseId,
      lessonId,
      count: Math.max(1, toNonNegInt(entry.count, 1)),
      stage,
      nextReviewAt: sanitizeFutureOrPastTimestamp(entry.nextReviewAt, defaultNext),
      lastMissedAt:
        typeof entry.lastMissedAt === 'string' && entry.lastMissedAt ? entry.lastMissedAt : new Date(now).toISOString(),
    }
  }
  return clean
}

export function sanitizeGameState(raw: unknown, now = Date.now()): GameState {
  if (!isRecord(raw)) return { ...initialGameState, lastHeartUpdate: now, lessons: {}, mistakes: {} }
  const streak = toNonNegInt(raw.streak, 0)
  const longestStreak = Math.max(streak, toNonNegInt(raw.longestStreak, streak))
  return {
    xp: toNonNegInt(raw.xp, 0),
    streak,
    longestStreak,
    lastActiveDate: sanitizeDate(raw.lastActiveDate),
    hearts: sanitizeHearts(raw.hearts),
    lastHeartUpdate: sanitizeTimestamp(raw.lastHeartUpdate, now),
    lessons: sanitizeLessons(raw.lessons),
    mistakes: sanitizeMistakes(raw.mistakes, now),
  }
}

function sanitizeProfile(raw: unknown, fallbackIndex: number, now: number): FamilyProfile | null {
  if (!isRecord(raw)) return null
  const game = sanitizeGameState(raw, now)
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : fallbackIndex === 0 ? 'default' : makeId()
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 24) : `Jogador ${fallbackIndex + 1}`
  const avatar = typeof raw.avatar === 'string' && raw.avatar.trim() ? raw.avatar.trim() : FAMILY_AVATARS[fallbackIndex % FAMILY_AVATARS.length]
  const createdAt = typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date(now).toISOString()
  return normalizeProfile({
    ...game,
    id,
    name,
    avatar,
    createdAt,
  })
}

function createDefaultProfile(now = Date.now(), game?: GameState): FamilyProfile {
  return normalizeProfile({
    ...(game ?? { ...initialGameState, lastHeartUpdate: now, lessons: {}, mistakes: {} }),
    id: 'default',
    name: 'Jogador 1',
    avatar: '🦁',
    createdAt: new Date(now).toISOString(),
  })
}

/** Sanitiza um payload arbitrário vindo do localStorage (exportado para testes). */
export function sanitizeFamilyStore(parsed: unknown, now = Date.now()): FamilyStoreState | null {
  if (!isRecord(parsed) || !Array.isArray(parsed.profiles)) return null
  const seenIds = new Set<string>()
  const validProfiles: FamilyProfile[] = []
  for (const item of parsed.profiles) {
    const clean = sanitizeProfile(item, validProfiles.length, now)
    if (clean && !seenIds.has(clean.id)) {
      seenIds.add(clean.id)
      validProfiles.push(clean)
    }
  }
  if (validProfiles.length === 0) return null
  const requestedActive = typeof parsed.activeProfileId === 'string' ? parsed.activeProfileId : ''
  return normalizeFamily({
    activeProfileId: seenIds.has(requestedActive) ? requestedActive : validProfiles[0].id,
    profiles: validProfiles,
  })
}

/** Aplica regras dependentes do tempo: quebra de ofensiva e regeneração de vidas. */
function normalizeProfile(s: FamilyProfile): FamilyProfile {
  let next = s
  // Ofensiva quebra se o último dia ativo foi antes de ontem
  if (next.lastActiveDate && next.lastActiveDate !== localDate() && next.lastActiveDate !== yesterday() && next.streak > 0) {
    next = { ...next, streak: 0 }
  }
  // Regeneração passiva de corações
  if (next.hearts < MAX_HEARTS) {
    const now = Date.now()
    const elapsed = Math.max(0, now - next.lastHeartUpdate)
    const gained = Math.floor(elapsed / HEART_REGEN_MS)
    if (gained > 0) {
      const hearts = Math.min(MAX_HEARTS, next.hearts + gained)
      next = {
        ...next,
        hearts,
        lastHeartUpdate: hearts === MAX_HEARTS ? now : next.lastHeartUpdate + gained * HEART_REGEN_MS,
      }
    }
  }
  return next
}

function normalizeFamily(store: FamilyStoreState): FamilyStoreState {
  let changed = false
  const profiles = store.profiles.map((p) => {
    const n = normalizeProfile(p)
    if (n !== p) changed = true
    return n
  })
  const activeExists = profiles.some((p) => p.id === store.activeProfileId)
  const activeProfileId = activeExists ? store.activeProfileId : (profiles[0]?.id ?? 'default')
  if (!changed && activeProfileId === store.activeProfileId) return store
  return { activeProfileId, profiles }
}

// ---------- persistência (com sanitização e migração transparente do formato v1) ----------
function load(): FamilyStoreState {
  const now = Date.now()
  try {
    const rawFamily = typeof localStorage !== 'undefined' ? localStorage.getItem(FAMILY_STORAGE_KEY) : null
    if (rawFamily) {
      const sanitized = sanitizeFamilyStore(JSON.parse(rawFamily), now)
      if (sanitized) return sanitized
    }

    // Migra dados existentes do speakquest:v1 se houver
    const rawLegacy = typeof localStorage !== 'undefined' ? localStorage.getItem(LEGACY_STORAGE_KEY) : null
    const legacyGame = rawLegacy ? sanitizeGameState(JSON.parse(rawLegacy), now) : undefined
    const defaultProfile = createDefaultProfile(now, legacyGame)

    const initialStore: FamilyStoreState = {
      activeProfileId: defaultProfile.id,
      profiles: [defaultProfile],
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(initialStore))
    }
    return initialStore
  } catch {
    const fallback = createDefaultProfile(now)
    return { activeProfileId: fallback.id, profiles: [fallback] }
  }
}

let familyState: FamilyStoreState = load()
const listeners = new Set<() => void>()

function getActiveProfile(store = familyState): FamilyProfile {
  return store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0]
}

// ---------- snapshots derivados com estabilidade referencial ----------
export type GameSnapshot = FamilyProfile & {
  profiles: FamilyProfile[]
  activeProfile: FamilyProfile
}

export type UseGameStoreReturn = GameSnapshot & typeof gameActions

let cachedSource: FamilyStoreState | null = null
let cachedSnapshot: GameSnapshot | null = null
let cachedStoreReturn: UseGameStoreReturn | null = null

function getSnapshot(): GameSnapshot {
  if (cachedSource === familyState && cachedSnapshot) return cachedSnapshot
  const activeProfile = getActiveProfile(familyState)
  cachedSource = familyState
  cachedSnapshot = {
    ...activeProfile,
    activeProfile,
    profiles: familyState.profiles,
  }
  cachedStoreReturn = {
    ...cachedSnapshot,
    ...gameActions,
  }
  return cachedSnapshot
}

function getStoreReturn(): UseGameStoreReturn {
  getSnapshot()
  return cachedStoreReturn!
}

function setFamilyState(updater: (s: FamilyStoreState) => FamilyStoreState) {
  const next = updater(familyState)
  if (next === familyState) return
  familyState = next
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(familyState))
    }
  } catch {
    /* storage cheio/privado: segue apenas em memória */
  }
  listeners.forEach((l) => l())
}

function updateActiveProfile(updater: (p: FamilyProfile) => FamilyProfile) {
  setFamilyState((store) => {
    const current = getActiveProfile(store)
    const updated = updater(current)
    if (updated === current) return store
    return {
      ...store,
      profiles: store.profiles.map((p) => (p.id === current.id ? updated : p)),
    }
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Reavalia regras de tempo periodicamente e ao voltar para a aba
if (typeof window !== 'undefined') {
  const tick = () => {
    const n = normalizeFamily(familyState)
    if (n !== familyState) setFamilyState(() => n)
  }
  window.setInterval(tick, 60_000)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && tick())
  window.addEventListener('storage', (e) => {
    if (e.key === FAMILY_STORAGE_KEY) {
      familyState = load()
      listeners.forEach((l) => l())
    }
  })
}

// ---------- ações (singleton estável — nunca muda de referência) ----------
export const gameActions = Object.freeze({
  loseHeart() {
    updateActiveProfile((s) => ({
      ...s,
      hearts: Math.max(0, s.hearts - 1),
      lastHeartUpdate: s.hearts === MAX_HEARTS ? Date.now() : s.lastHeartUpdate,
    }))
  },

  refillHearts() {
    updateActiveProfile((s) => ({ ...s, hearts: MAX_HEARTS, lastHeartUpdate: Date.now() }))
  },

  /** Registra um erro no banco de Repetição Espaçada (agenda revisão para 1 dia). */
  recordMistake(exerciseId: string, lessonId: string, now = Date.now()) {
    updateActiveProfile((s) => {
      const prev = s.mistakes[exerciseId]
      return {
        ...s,
        mistakes: {
          ...s.mistakes,
          [exerciseId]: {
            exerciseId,
            lessonId: lessonId || prev?.lessonId || '',
            count: (prev?.count ?? 0) + 1,
            stage: 0,
            nextReviewAt: now + SRS_INTERVALS_DAYS[0] * DAY_MS,
            lastMissedAt: new Date(now).toISOString(),
          },
        },
      }
    })
  },

  /** Avança o estágio SRS do exercício revisado com sucesso (1d → 3d → 7d → 14d → graduado). */
  resolveMistake(exerciseId: string, now = Date.now()) {
    updateActiveProfile((s) => {
      const prev = s.mistakes[exerciseId]
      if (!prev) return s
      const nextStage = prev.stage + 1
      const nextMistakes = { ...s.mistakes }
      if (nextStage >= SRS_INTERVALS_DAYS.length) {
        delete nextMistakes[exerciseId]
      } else {
        nextMistakes[exerciseId] = {
          ...prev,
          stage: nextStage,
          nextReviewAt: now + SRS_INTERVALS_DAYS[nextStage] * DAY_MS,
        }
      }
      return { ...s, mistakes: nextMistakes }
    })
  },

  /** Conclui uma sessão de Revisão de Erros: soma XP, mantém ofensiva e recarrega vidas. */
  completeReviewSession(xpEarned: number, refillHearts = true) {
    const safeXp = toNonNegInt(xpEarned, 0)
    updateActiveProfile((s) => {
      const today = localDate()
      let streak = s.streak
      if (s.lastActiveDate !== today) {
        streak = s.lastActiveDate === yesterday() ? s.streak + 1 : 1
      }
      return {
        ...s,
        xp: s.xp + safeXp,
        streak,
        longestStreak: Math.max(s.longestStreak, streak),
        lastActiveDate: today,
        hearts: refillHearts ? MAX_HEARTS : s.hearts,
        lastHeartUpdate: refillHearts ? Date.now() : s.lastHeartUpdate,
      }
    })
  },

  /** Conclui a lição: soma XP, atualiza ofensiva e regenera as vidas. */
  completeLesson(lessonId: string, xpEarned: number) {
    const safeXp = toNonNegInt(xpEarned, 0)
    updateActiveProfile((s) => {
      const today = localDate()
      let streak = s.streak
      if (s.lastActiveDate !== today) {
        streak = s.lastActiveDate === yesterday() ? s.streak + 1 : 1
      }
      const prev = s.lessons[lessonId]
      return {
        ...s,
        xp: s.xp + safeXp,
        streak,
        longestStreak: Math.max(s.longestStreak, streak),
        lastActiveDate: today,
        hearts: MAX_HEARTS,
        lastHeartUpdate: Date.now(),
        lessons: {
          ...s.lessons,
          [lessonId]: {
            timesCompleted: (prev?.timesCompleted ?? 0) + 1,
            bestXp: Math.max(prev?.bestXp ?? 0, safeXp),
            lastCompletedAt: new Date().toISOString(),
          },
        },
      }
    })
  },

  resetProgress() {
    updateActiveProfile((s) => ({
      ...s,
      ...initialGameState,
      lessons: {},
      mistakes: {},
      lastHeartUpdate: Date.now(),
    }))
  },

  // ---------- gestão de perfis da família ----------
  switchProfile(profileId: string) {
    setFamilyState((store) => {
      if (store.activeProfileId === profileId || !store.profiles.some((p) => p.id === profileId)) return store
      return { ...store, activeProfileId: profileId }
    })
  },

  addProfile(name: string, avatar: string) {
    const cleanName = name.trim().slice(0, 24) || 'Familiar'
    const now = Date.now()
    const newProfile: FamilyProfile = {
      ...initialGameState,
      lessons: {},
      mistakes: {},
      lastHeartUpdate: now,
      id: makeId(),
      name: cleanName,
      avatar: avatar || '🦁',
      createdAt: new Date(now).toISOString(),
    }
    setFamilyState((store) => ({
      activeProfileId: newProfile.id,
      profiles: [...store.profiles, newProfile],
    }))
  },

  updateProfileInfo(profileId: string, name: string, avatar: string) {
    const cleanName = name.trim().slice(0, 24)
    if (!cleanName) return
    setFamilyState((store) => ({
      ...store,
      profiles: store.profiles.map((p) => (p.id === profileId ? { ...p, name: cleanName, avatar } : p)),
    }))
  },

  deleteProfile(profileId: string) {
    setFamilyState((store) => {
      if (store.profiles.length <= 1) return store
      const remaining = store.profiles.filter((p) => p.id !== profileId)
      const activeProfileId = store.activeProfileId === profileId ? remaining[0].id : store.activeProfileId
      return { activeProfileId, profiles: remaining }
    })
  },

  /** Recarrega do localStorage (útil em testes unitários). */
  _reloadFromStorage() {
    familyState = load()
    listeners.forEach((l) => l())
  },
})

// ---------- seletores ----------
export function isLessonCompleted(s: GameState, lessonId: string) {
  return !!s.lessons[lessonId]
}

/** Uma lição é liberada quando a anterior (na ordem global) foi concluída. */
export function isLessonUnlocked(s: GameState, lessonId: string) {
  const idx = ALL_LESSON_METAS.findIndex((l) => l.id === lessonId)
  if (idx <= 0) return true
  return isLessonCompleted(s, ALL_LESSON_METAS[idx - 1].id)
}

export function didPracticeToday(s: GameState) {
  return s.lastActiveDate === localDate()
}

/** Milissegundos até o próximo coração regenerar (0 se cheio). */
export function msToNextHeart(s: GameState) {
  if (s.hearts >= MAX_HEARTS) return 0
  const last = Number.isFinite(s.lastHeartUpdate) ? s.lastHeartUpdate : Date.now()
  return Math.max(0, HEART_REGEN_MS - Math.max(0, Date.now() - last))
}

/** Erros prontos para revisão agora (nextReviewAt <= now), ordenados pelos mais urgentes. */
export function getDueMistakes(s: GameState, now = Date.now()): MistakeRecord[] {
  return Object.values(s.mistakes)
    .filter((m) => m.nextReviewAt <= now)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt || b.count - a.count)
}

/** Todos os erros salvos no perfil, ordenados pelo próximo agendamento. */
export function getAllMistakes(s: GameState): MistakeRecord[] {
  return Object.values(s.mistakes).sort((a, b) => a.nextReviewAt - b.nextReviewAt || b.count - a.count)
}

// ---------- hooks ----------

/** Snapshot somente-leitura com estabilidade referencial (só muda quando o estado muda). */
export function useGameSnapshot(): GameSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/** Ações estáveis (nunca invalidam useCallback/useEffect). */
export function useGameActions(): typeof gameActions {
  return gameActions
}

/** Hook completo compatível com consumidores existentes (estável entre renders sem mutação). */
export function useGameStore(): UseGameStoreReturn {
  return useSyncExternalStore(subscribe, getStoreReturn, getStoreReturn)
}
