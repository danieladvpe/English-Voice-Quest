import { motion } from 'framer-motion'
import { HeartCrack, RotateCcw } from 'lucide-react'
import { getAllMistakes, msToNextHeart, useGameActions, useGameSnapshot } from '../store/useGameStore'

/** Tela exibida quando as vidas acabam, com opção de revisar erros (SRS) para recarregar vidas. */
export function OutOfHearts({ onExit, onStartReview }: { onExit: () => void; onStartReview?: () => void }) {
  const game = useGameSnapshot()
  const actions = useGameActions()
  const minutes = Math.ceil(msToNextHeart(game) / 60000)
  const mistakeCount = getAllMistakes(game).length

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }}>
        <HeartCrack className="h-24 w-24 fill-duo-red/20 text-duo-red" />
      </motion.div>
      <h1 className="text-3xl font-black">Suas vidas acabaram!</h1>
      <p className="max-w-sm text-duo-gray-dark">
        Uma nova vida regenera em ~{minutes} min, e todas são recarregadas quando você conclui uma lição ou revisão de erros.
      </p>
      {mistakeCount > 0 && onStartReview && (
        <button
          type="button"
          onClick={onStartReview}
          className="btn-primary mt-2 flex w-full max-w-sm items-center justify-center gap-2 py-3.5"
        >
          <RotateCcw className="h-5 w-5" />
          Revisar erros ({mistakeCount}) para recarregar ❤️
        </button>
      )}
      <button
        type="button"
        onClick={() => actions.refillHearts()}
        className="btn-blue mt-2 w-full max-w-sm py-3.5"
      >
        Recarregar vidas (modo treino)
      </button>
      <button type="button" onClick={onExit} className="w-full max-w-sm py-3 font-extrabold uppercase text-duo-gray-dark">
        Voltar para a trilha
      </button>
    </div>
  )
}
