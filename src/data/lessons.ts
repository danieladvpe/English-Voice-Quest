import type { Lesson, Unit } from '../types'
import unit1 from './units/u1'
import unit2 from './units/u2'
import unit3 from './units/u3'
import unit4 from './units/u4'
import unit5 from './units/u5'
import unit6 from './units/u6'
import unit7 from './units/u7'
import unit8 from './units/u8'
import unit9 from './units/u9'
import unit10 from './units/u10'
import unit11 from './units/u11'
import unit12 from './units/u12'

export const UNITS: Unit[] = [unit1, unit2, unit3, unit4, unit5, unit6, unit7, unit8, unit9, unit10, unit11, unit12]

/** Lista linear de lições (uso em testes/inspeção completa; o app usa unitsMeta.ts). */
export const ALL_LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons)

export function findLesson(lessonId: string): { lesson: Lesson; unit: Unit } | undefined {
  for (const unit of UNITS) {
    const lesson = unit.lessons.find((l) => l.id === lessonId)
    if (lesson) return { lesson, unit }
  }
  return undefined
}

export function findExerciseById(
  exerciseId: string,
): { exercise: Lesson['exercises'][number]; lesson: Lesson; unit: Unit } | undefined {
  for (const unit of UNITS) {
    for (const lesson of unit.lessons) {
      const exercise = lesson.exercises.find((e) => e.id === exerciseId)
      if (exercise) return { exercise, lesson, unit }
    }
  }
  return undefined
}
