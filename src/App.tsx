import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { TopBar } from './components/TopBar'
import { PathMap } from './components/PathMap'
import { findLessonMeta, loadExercisesByIds, loadLesson } from './data/unitsMeta'
import type { Lesson } from './types'
import { getAllMistakes, getDueMistakes, isLessonUnlocked, useGameSnapshot } from './store/useGameStore'
import { clearLessonCheckpoint, getActiveCheckpointLessonId } from './lib/lessonCheckpoint'

const LessonPlayer = lazy(() => import('./components/LessonPlayer').then((m) => ({ default: m.LessonPlayer })))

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

function isPlayableLessonMeta(lessonId: string): boolean {
  const found = findLessonMeta(lessonId)
  return !!(found && found.lesson.exerciseCount > 0)
}

function LessonLoadingScreen() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-white px-6 text-center" role="status" aria-live="polite">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-duo-gray border-t-duo-green" />
      <p className="text-sm font-extrabold uppercase tracking-wide text-duo-gray-dark">Carregando lição…</p>
    </div>
  )
}

export default function App() {
  const game = useGameSnapshot()
  const activeProfileId = game.activeProfile.id

  const [view, setView] = useState<View>(() => {
    const hist = readHistoryState()
    if (hist?.screen === 'lesson' && hist.lessonId && isPlayableLessonMeta(hist.lessonId)) {
      return { screen: 'lesson', lessonId: hist.lessonId }
    }
    const checkpointLessonId = getActiveCheckpointLessonId(activeProfileId)
    if (checkpointLessonId && isPlayableLessonMeta(checkpointLessonId)) {
      return { screen: 'lesson', lessonId: checkpointLessonId }
    }
    return { screen: 'path' }
  })

  // Lição carregada dinamicamente via import() por unidade
  const [loadedLesson, setLoadedLesson] = useState<Lesson | null>(null)
  const [loadingReview, setLoadingReview] = useState(false)

  // Handler registrado pelo LessonPlayer para interceptar o botão Voltar (Android/PWA)
  const lessonBackHandlerRef = useRef<(() => boolean) | null>(null)
  const intentionalExitRef = useRef(false)
  const viewRef = useRef(view)
  viewRef.current = view
  const gameRef = useRef(game)
  gameRef.current = game

  // Carrega o chunk da unidade sob demanda quando view.screen === 'lesson'
  useEffect(() => {
    if (view.screen !== 'lesson') {
      setLoadedLesson(null)
      return
    }
    let cancelled = false
    setLoadedLesson(null)
    void loadLesson(view.lessonId).then((found) => {
      if (cancelled) return
      if (found && found.lesson.exercises.length > 0) {
        setLoadedLesson(found.lesson)
      } else {
        setView({ screen: 'path' })
      }
    })
    return () => {
      cancelled = true
    }
  }, [view])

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
        isPlayableLessonMeta(nextState.lessonId) &&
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

  const startReview = useCallback(async () => {
    const currentGame = gameRef.current
    const due = getDueMistakes(currentGame)
    const pool = (due.length > 0 ? due : getAllMistakes(currentGame)).slice(0, MAX_REVIEW_EXERCISES)
    if (pool.length === 0) return

    setLoadingReview(true)
    try {
      const exercises = await loadExercisesByIds(pool.map((m) => m.exerciseId))
      if (exercises.length === 0) return
      const reviewLesson: Lesson = {
        id: 'srs-review',
        title: 'Revisão de Erros',
        description: 'Prática espaçada das frases que você errou anteriormente',
        exercises,
      }
      const currentView = viewRef.current
      if (currentView.screen === 'lesson') {
        clearLessonCheckpoint(currentGame.activeProfile.id, currentView.lessonId)
        window.history.replaceState({ screen: 'review', hasBackEntry: true } satisfies HistoryRouteState, '')
      } else {
        window.history.pushState({ screen: 'review', hasBackEntry: true } satisfies HistoryRouteState, '')
      }
      setView({ screen: 'review', reviewLesson, sessionKey: Date.now() })
    } finally {
      setLoadingReview(false)
    }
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

  if (loadingReview) {
    return <LessonLoadingScreen />
  }

  if (view.screen === 'review') {
    return (
      <Suspense fallback={<LessonLoadingScreen />}>
        <LessonPlayer
          key={`review-${activeProfileId}-${view.sessionKey}`}
          profileId={activeProfileId}
          lesson={view.reviewLesson}
          mode="review"
          onExit={exitSession}
          registerBackHandler={registerBackHandler}
        />
      </Suspense>
    )
  }

  if (view.screen === 'lesson') {
    if (!loadedLesson || loadedLesson.id !== view.lessonId) {
      return <LessonLoadingScreen />
    }
    return (
      <Suspense fallback={<LessonLoadingScreen />}>
        <LessonPlayer
          key={`${activeProfileId}-${view.lessonId}`}
          profileId={activeProfileId}
          lesson={loadedLesson}
          mode="lesson"
          onExit={exitSession}
          onStartReview={() => void startReview()}
          registerBackHandler={registerBackHandler}
        />
      </Suspense>
    )
  }

  return (
    <div className="min-h-full bg-white">
      <TopBar />
      <PathMap onStartLesson={startLesson} onStartReview={() => void startReview()} />
    </div>
  )
}
