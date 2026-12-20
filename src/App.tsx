import { useCallback, useEffect, useRef, useState } from 'react'
import { TopBar } from './components/TopBar'
import { PathMap } from './components/PathMap'
import { LessonPlayer } from './components/LessonPlayer'
import { findLesson } from './data/lessons'
import { isLessonUnlocked, useGameSnapshot } from './store/useGameStore'
import { clearLessonCheckpoint, getActiveCheckpointLessonId } from './lib/lessonCheckpoint'

type View = { screen: 'path' } | { screen: 'lesson'; lessonId: string }

interface HistoryRouteState {
  screen: 'path' | 'lesson'
  lessonId?: string
  hasBackEntry?: boolean
}

function readHistoryState(): HistoryRouteState | null {
  if (typeof window === 'undefined') return null
  const st = window.history.state as Partial<HistoryRouteState> | null
  if (!st || (st.screen !== 'path' && st.screen !== 'lesson')) return null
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
      if (currentView.screen === 'lesson') {
        const intercepted = lessonBackHandlerRef.current?.() ?? false
        if (intercepted) {
          // Reinsere o estado da lição no histórico para manter a interceptação ativa
          window.history.pushState(
            { screen: 'lesson', lessonId: currentView.lessonId, hasBackEntry: true } satisfies HistoryRouteState,
            '',
          )
          return
        }
        clearLessonCheckpoint(currentGame.activeProfile.id, currentView.lessonId)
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

  const exitLesson = useCallback(() => {
    const currentView = viewRef.current
    if (currentView.screen === 'lesson') {
      clearLessonCheckpoint(activeProfileId, currentView.lessonId)
    }
    setView({ screen: 'path' })
    const hist = readHistoryState()
    if (hist?.screen === 'lesson' && hist.hasBackEntry) {
      intentionalExitRef.current = true
      window.history.back()
    } else {
      window.history.replaceState({ screen: 'path' } satisfies HistoryRouteState, '')
    }
  }, [activeProfileId])

  const registerBackHandler = useCallback((handler: (() => boolean) | null) => {
    lessonBackHandlerRef.current = handler
  }, [])

  if (view.screen === 'lesson') {
    const found = findLesson(view.lessonId)
    if (found && found.lesson.exercises.length > 0) {
      return (
        <LessonPlayer
          key={`${activeProfileId}-${view.lessonId}`}
          profileId={activeProfileId}
          lesson={found.lesson}
          onExit={exitLesson}
          registerBackHandler={registerBackHandler}
        />
      )
    }
  }

  return (
    <div className="min-h-full bg-white">
      <TopBar />
      <PathMap onStartLesson={startLesson} />
    </div>
  )
}
