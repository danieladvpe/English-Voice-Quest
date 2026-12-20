import type { Exercise, Lesson } from '../types'
import type { AnswerResult } from '../components/exercises/shared'

// =====================================================================
// Checkpoint da lição em andamento via sessionStorage (por perfil/lição)
// =====================================================================

const CHECKPOINT_PREFIX = 'speakquest:checkpoint:v1:'
const ACTIVE_LESSON_PREFIX = 'speakquest:active-lesson:v1:'
const MAX_ELAPSED_SECONDS = 86_400

interface StoredCheckpoint {
  lessonId: string
  queueIds: string[]
  index: number
  solved: number
  mistakes: number
  retriedIds: string[]
  elapsedSeconds: number
  result: AnswerResult | null
  savedAt: number
}

export interface RestoredLessonCheckpoint {
  queue: Exercise[]
  index: number
  solved: number
  mistakes: number
  retriedIds: string[]
  elapsedSeconds: number
  result: AnswerResult | null
}

function checkpointKey(profileId: string, lessonId: string) {
  return `${CHECKPOINT_PREFIX}${profileId}:${lessonId}`
}

function activeLessonKey(profileId: string) {
  return `${ACTIVE_LESSON_PREFIX}${profileId}`
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function toIntInRange(v: unknown, min: number, max: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null
  const n = Math.floor(v)
  return n >= min && n <= max ? n : null
}

function sanitizeResult(raw: unknown): AnswerResult | null {
  if (raw === null || raw === undefined) return null
  if (!isRecord(raw)) return null
  const status = raw.status
  if (status !== 'correct' && status !== 'wrong' && status !== 'skipped') return null
  return {
    status,
    ...(typeof raw.correctAnswer === 'string' ? { correctAnswer: raw.correctAnswer } : {}),
    ...(typeof raw.note === 'string' ? { note: raw.note } : {}),
  }
}

export function loadLessonCheckpoint(profileId: string, lesson: Lesson): RestoredLessonCheckpoint | null {
  if (typeof window === 'undefined' || lesson.exercises.length === 0) return null
  try {
    const raw = sessionStorage.getItem(checkpointKey(profileId, lesson.id))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.lessonId !== lesson.id || !Array.isArray(parsed.queueIds)) {
      clearLessonCheckpoint(profileId, lesson.id)
      return null
    }

    const byId = new Map(lesson.exercises.map((ex) => [ex.id, ex]))
    const maxQueueLen = lesson.exercises.length * 2
    if (parsed.queueIds.length < lesson.exercises.length || parsed.queueIds.length > maxQueueLen) {
      clearLessonCheckpoint(profileId, lesson.id)
      return null
    }

    const queue: Exercise[] = []
    for (const id of parsed.queueIds) {
      if (typeof id !== 'string') return null
      const ex = byId.get(id)
      if (!ex) {
        clearLessonCheckpoint(profileId, lesson.id)
        return null
      }
      queue.push(ex)
    }

    const index = toIntInRange(parsed.index, 0, queue.length - 1)
    const solved = toIntInRange(parsed.solved, 0, lesson.exercises.length)
    const mistakes = toIntInRange(parsed.mistakes, 0, maxQueueLen)
    const elapsedSeconds = toIntInRange(parsed.elapsedSeconds, 0, MAX_ELAPSED_SECONDS)
    if (index === null || solved === null || mistakes === null || elapsedSeconds === null) {
      clearLessonCheckpoint(profileId, lesson.id)
      return null
    }

    const retriedIds = Array.isArray(parsed.retriedIds)
      ? parsed.retriedIds.filter((id): id is string => typeof id === 'string' && byId.has(id))
      : []

    return {
      queue,
      index,
      solved,
      mistakes,
      retriedIds,
      elapsedSeconds,
      result: sanitizeResult(parsed.result),
    }
  } catch {
    clearLessonCheckpoint(profileId, lesson.id)
    return null
  }
}

export function saveLessonCheckpoint(
  profileId: string,
  lessonId: string,
  data: {
    queue: Exercise[]
    index: number
    solved: number
    mistakes: number
    retriedIds: string[]
    elapsedSeconds: number
    result: AnswerResult | null
  },
): void {
  if (typeof window === 'undefined') return
  const payload: StoredCheckpoint = {
    lessonId,
    queueIds: data.queue.map((ex) => ex.id),
    index: data.index,
    solved: data.solved,
    mistakes: data.mistakes,
    retriedIds: data.retriedIds,
    elapsedSeconds: Math.max(0, Math.min(MAX_ELAPSED_SECONDS, Math.floor(data.elapsedSeconds))),
    result: data.result,
    savedAt: Date.now(),
  }
  try {
    sessionStorage.setItem(checkpointKey(profileId, lessonId), JSON.stringify(payload))
    sessionStorage.setItem(activeLessonKey(profileId), lessonId)
  } catch {
    /* sessionStorage indisponível ou cheio */
  }
}

export function clearLessonCheckpoint(profileId: string, lessonId?: string): void {
  if (typeof window === 'undefined') return
  try {
    const active = sessionStorage.getItem(activeLessonKey(profileId))
    const targetLessonId = lessonId ?? active ?? undefined
    if (targetLessonId) {
      sessionStorage.removeItem(checkpointKey(profileId, targetLessonId))
    }
    if (!lessonId || active === lessonId) {
      sessionStorage.removeItem(activeLessonKey(profileId))
    }
  } catch {
    /* ignore */
  }
}

export function getActiveCheckpointLessonId(profileId: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    const lessonId = sessionStorage.getItem(activeLessonKey(profileId))
    if (!lessonId) return null
    if (!sessionStorage.getItem(checkpointKey(profileId, lessonId))) {
      sessionStorage.removeItem(activeLessonKey(profileId))
      return null
    }
    return lessonId
  } catch {
    return null
  }
}
