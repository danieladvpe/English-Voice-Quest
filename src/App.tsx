import { useCallback, useEffect, useRef, useState } from 'react'
import { TopBar } from './components/TopBar'
import { PathMap } from './components/PathMap'
import { LessonPlayer } from './components/LessonPlayer'
import { findExerciseById, findLesson } from './data/lessons'
import type { Lesson } from './types'
import { getAllMistakes, getDueMistakes, isLessonUnlocked, useGameSnapshot } from './store/useGameStore'
import { clearLessonCheckpoint, getActiveCheckpointLessonId } from './lib/lessonCheckpoint'

type View =
  | { screen: 'path' }
  | { screen: 'lesson'; lessonId: string }
  | { screen: 'review'; reviewLesson: Lesson; sessionKey: number }

interface HistoryRouteState {
  screen: 'path' | 'lesson' | 'review'
  lessonId?: string
  hasBackEntry?: boolean
}

const MAX_REVIEW_EXERCISES = 5

function readHistoryState(): HistoryRouteState | null {
  if (typeof window === 'undefined') return null
  const st = window.history.state as Partial<HistoryRouteState> | null
  if (!st || (st.screen !== 'path' && st.screen !== 'lesson' && st.screen !== 'review')) return null
  return {
    screen: st.screen,
    lessonId: typeof st.lessonId === 'string' ? st.lessonId : undefined,
    hasBackEntry: st.hasBackEntry === true,
  }
}

function isPlayableLesson(lessonId: string): boolean {
  const found = findLesson(lessonId)
  return !!(found && found.lesson.exercises.length > 0)
}

function buildReviewLesson(game: ReturnType<typeof useGameSnapshot>): Lesson | null {
  const due = getDueMistakes(game)
  const pool = due.length > 0 ? due : getAllMistakes(game)
  const exercises = pool
    .map((m) => findExerciseById(m.exerciseId)?.exercise)
    .filter((ex): ex is Lesson['exercises'][number] => !!ex)
    .slice(0, MAX_REVIEW_EXERCISES)

  if (exercises.length === 0) return null
  return {
    id: 'srs-review',
    title: 'Revisão de Erros',
    description: 'Prática espaçada das frases que você errou anteriormente',
    exercises,
  }
}

export default function App() {
  const game = useGameSnapshot()
  const activeProfileId = game.activeProfile.id

  const [view, setView] = useState<View>(() => {
    const hist = readHistoryState()
    if (hist?.screen === 'lesson' && hist.lessonId && isPlayableLesson(hist.lessonId)) {
      return { screen: 'lesson', lessonId: hist.lessonId }
    }
    const checkpointLessonId = getActiveCheckpointLessonId(activeProfileId)
    if (checkpointLessonId && isPlayableLesson(checkpointLessonId)) {
      return { screen: 'lesson', lessonId: checkpointLessonId }
    }
    return { screen: 'path' }
  })

  // Handler registrado pelo LessonPlayer para interceptar o botão Voltar (Android/PWA)
  const lessonBackHandlerRef = useRef<(() => boolean) | null>(null)
  const intentionalExitRef = useRef(false)
  const viewRef = useRef(view)
  viewRef.current = view
  const gameRef = useRef(game)
  gameRef.current = game

  // Garante uma entrada base válida no histórico para o botão Voltar não fechar o PWA
  useEffect(() => {
    const hist = readHistoryState()
    if (view.screen === 'lesson') {
      if (hist?.screen !== 'lesson' || !hist.hasBackEntry) {
        window.history.replaceState({ screen: 'path' } satisfies HistoryRouteState, '')
        window.history.pushState({ screen: 'lesson', lessonId: view.lessonId, hasBackEntry: true } satisfies HistoryRouteState, '')
      }
    } else if (!hist) {
      window.history.replaceState({ screen: 'path' } satisfies HistoryRouteState, '')
    }
    // Executa apenas na montagem inicial
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Listener global de popstate estável (botão Voltar físico/gesto do Android ou navegador)
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (intentionalExitRef.current) {
        intentionalExitRef.current = false
        return
      }

      const currentView = viewRef.current
      const currentGame = gameRef.current
      if (currentView.screen === 'lesson' || currentView.screen === 'review') {
        const intercepted = lessonBackHandlerRef.current?.() ?? false
        if (intercepted) {
          // Reinsere o estado da sessão no histórico para manter a interceptação ativa
          window.history.pushState(
            currentView.screen === 'lesson'
              ? ({ screen: 'lesson', lessonId: currentView.lessonId, hasBackEntry: true } satisfies HistoryRouteState)
              : ({ screen: 'review', hasBackEntry: true } satisfies HistoryRouteState),
            '',
          )
          return
        }
        if (currentView.screen === 'lesson') {
          clearLessonCheckpoint(currentGame.activeProfile.id, currentView.lessonId)
        }
        setView({ screen: 'path' })
        return
      }

      // Caso o usuário avance (Forward) no histórico para uma lição
      const nextState = e.state as Partial<HistoryRouteState> | null
      if (
        nextState?.screen === 'lesson' &&
        typeof nextState.lessonId === 'string' &&
        isPlayableLesson(nextState.lessonId) &&
        isLessonUnlocked(currentGame, nextState.lessonId)
      ) {
        setView({ screen: 'lesson', lessonId: nextState.lessonId })
      } else {
        setView({ screen: 'path' })
      }
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const startLesson = useCallback((lessonId: string) => {
    window.history.pushState({ screen: 'lesson', lessonId, hasBackEntry: true } satisfies HistoryRouteState, '')
    setView({ screen: 'lesson', lessonId })
  }, [])

  const startReview = useCallback(() => {
    const reviewLesson = buildReviewLesson(gameRef.current)
    if (!reviewLesson) return
    const currentView = viewRef.current
    if (currentView.screen === 'lesson') {
      clearLessonCheckpoint(gameRef.current.activeProfile.id, currentView.lessonId)
      window.history.replaceState({ screen: 'review', hasBackEntry: true } satisfies HistoryRouteState, '')
    } else {
      window.history.pushState({ screen: 'review', hasBackEntry: true } satisfies HistoryRouteState, '')
    }
    setView({ screen: 'review', reviewLesson, sessionKey: Date.now() })
  }, [])

  const exitSession = useCallback(() => {
    const currentView = viewRef.current
    if (currentView.screen === 'lesson') {
      clearLessonCheckpoint(gameRef.current.activeProfile.id, currentView.lessonId)
    }
    setView({ screen: 'path' })
    const hist = readHistoryState()
    if ((hist?.screen === 'lesson' || hist?.screen === 'review') && hist.hasBackEntry) {
      intentionalExitRef.current = true
      window.history.back()
    } else {
      window.history.replaceState({ screen: 'path' } satisfies HistoryRouteState, '')
    }
  }, [])

  const registerBackHandler = useCallback((handler: (() => boolean) | null) => {
    lessonBackHandlerRef.current = handler
  }, [])

  if (view.screen === 'review') {
    return (
      <LessonPlayer
        key={`review-${activeProfileId}-${view.sessionKey}`}
        profileId={activeProfileId}
        lesson={view.reviewLesson}
        mode="review"
        onExit={exitSession}
        registerBackHandler={registerBackHandler}
      />
    )
  }

  if (view.screen === 'lesson') {
    const found = findLesson(view.lessonId)
    if (found && found.lesson.exercises.length > 0) {
      return (
        <LessonPlayer
          key={`${activeProfileId}-${view.lessonId}`}
          profileId={activeProfileId}
          lesson={found.lesson}
          mode="lesson"
          onExit={exitSession}
          onStartReview={startReview}
          registerBackHandler={registerBackHandler}
        />
      )
    }
  }

  return (
    <div className="min-h-full bg-white">
      <TopBar />
      <PathMap onStartLesson={startLesson} onStartReview={startReview} />
    </div>
  )
}
