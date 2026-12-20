import { describe, expect, it } from 'vitest'
import { ALL_LESSONS, UNITS, findExerciseById } from '../lessons'
import { ALL_LESSON_METAS, UNITS_META, loadExercisesByIds, loadLesson } from '../unitsMeta'
import { compareSpeech, evaluateRoleplay, tokenize } from '../../lib/compare'

describe('Integridade do currículo completo (lessons.ts)', () => {
  const allExercises = ALL_LESSONS.flatMap((lesson) => lesson.exercises.map((exercise) => ({ lesson, exercise })))

  it('possui 12 unidades, 36 lições, 180 exercícios e todos os IDs únicos', () => {
    expect(UNITS.length).toBe(12)
    expect(ALL_LESSONS.length).toBe(36)
    expect(allExercises.length).toBe(180)

    const unitIds = new Set(UNITS.map((u) => u.id))
    const lessonIds = new Set(ALL_LESSONS.map((l) => l.id))
    const exerciseIds = new Set(allExercises.map(({ exercise }) => exercise.id))

    expect(unitIds.size).toBe(UNITS.length)
    expect(lessonIds.size).toBe(ALL_LESSONS.length)
    expect(exerciseIds.size).toBe(allExercises.length)

    for (const { exercise } of allExercises) {
      expect(findExerciseById(exercise.id)?.exercise.id).toBe(exercise.id)
    }
  })

  it('garante que todos os listening/build possuem 100% dos tokens de audio no wordBank', () => {
    const buildExercises = allExercises.filter(
      ({ exercise }) => exercise.type === 'listening' && exercise.mode === 'build',
    )
    expect(buildExercises.length).toBeGreaterThan(0)

    for (const { exercise } of buildExercises) {
      if (exercise.type !== 'listening' || exercise.mode !== 'build') continue
      const audioTokens = tokenize(exercise.audio)
      const bankTokenPool = exercise.wordBank.flatMap((w) => tokenize(w))

      // Checagem de multiconjunto: cada token do áudio existe no wordBank com multiplicidade suficiente
      const counts = new Map<string, number>()
      for (const t of bankTokenPool) counts.set(t, (counts.get(t) ?? 0) + 1)

      for (const token of audioTokens) {
        const remaining = counts.get(token) ?? 0
        expect(remaining, `Token "${token}" faltando no wordBank de ${exercise.id} ("${exercise.audio}")`).toBeGreaterThan(0)
        counts.set(token, remaining - 1)
      }
    }
  })

  it('garante que todos os listening/choice têm correctIndex dentro dos limites e opções válidas', () => {
    const choiceExercises = allExercises.filter(
      ({ exercise }) => exercise.type === 'listening' && exercise.mode === 'choice',
    )
    expect(choiceExercises.length).toBeGreaterThan(0)

    for (const { exercise } of choiceExercises) {
      if (exercise.type !== 'listening' || exercise.mode !== 'choice') continue
      expect(exercise.options.length, `${exercise.id} precisa de >= 2 opções`).toBeGreaterThanOrEqual(2)
      expect(exercise.correctIndex, `${exercise.id} correctIndex inválido`).toBeGreaterThanOrEqual(0)
      expect(exercise.correctIndex, `${exercise.id} correctIndex fora dos limites`).toBeLessThan(exercise.options.length)
      for (const opt of exercise.options) {
        expect(opt.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('garante que todos os exercícios de speaking pontuam 100% contra a própria frase-alvo', () => {
    const speakingExercises = allExercises.filter(({ exercise }) => exercise.type === 'speaking')
    expect(speakingExercises.length).toBeGreaterThan(0)

    for (const { exercise } of speakingExercises) {
      if (exercise.type !== 'speaking') continue
      const result = compareSpeech(exercise.text, exercise.text)
      expect(result.score, `${exercise.id} deveria pontuar 1`).toBe(1)
      expect(result.words.every((w) => w.correct)).toBe(true)
    }
  })

  it('garante que todas as sugestões de roleplay passam em evaluateRoleplay', () => {
    const roleplayExercises = allExercises.filter(({ exercise }) => exercise.type === 'roleplay')
    expect(roleplayExercises.length).toBeGreaterThan(0)

    for (const { exercise } of roleplayExercises) {
      if (exercise.type !== 'roleplay') continue
      expect(exercise.suggestedResponses.length).toBeGreaterThan(0)
      for (const suggestion of exercise.suggestedResponses) {
        const ev = evaluateRoleplay(exercise, suggestion.text)
        expect(ev.ok, `Sugestão "${suggestion.text}" deveria passar em ${exercise.id}`).toBe(true)
      }
    }
  })

  it('mantém unitsMeta e loaders dinâmicos 100% sincronizados com as 12 unidades', async () => {
    expect(UNITS_META.length).toBe(UNITS.length)
    expect(ALL_LESSON_METAS.length).toBe(ALL_LESSONS.length)

    const loadedFirst = await loadLesson('u1-l1')
    expect(loadedFirst?.lesson.exercises.length).toBe(5)

    const loadedLast = await loadLesson('u12-l3')
    expect(loadedLast?.lesson.exercises.length).toBe(5)

    const srsBatch = await loadExercisesByIds(['u1-l1-e2', 'u12-l3-e5'])
    expect(srsBatch.map((e) => e.id)).toEqual(['u1-l1-e2', 'u12-l3-e5'])
  })
})
