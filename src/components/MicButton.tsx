import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { Mic } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  isListening: boolean
  disabled?: boolean
  onStart: () => void
  onStop: () => void
}

const HOLD_THRESHOLD_MS = 450

/**
 * Microfone com dois modos de uso:
 *  - Toque rápido: começa a ouvir e para sozinho quando você termina de falar.
 *  - Segurar: grava enquanto pressionado (com setPointerCapture) e envia ao soltar.
 */
export function MicButton({ isListening, disabled, onStart, onStop }: Props) {
  const pressedAt = useRef<number | null>(null)
  const activePointerId = useRef<number | null>(null)

  const releaseCapture = (el: HTMLButtonElement, pointerId: number) => {
    try {
      if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId)
    } catch {
      /* ignore */
    }
  }

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (isListening) {
      onStop()
      return
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
      activePointerId.current = e.pointerId
    } catch {
      activePointerId.current = null
    }
    pressedAt.current = Date.now()
    onStart()
  }

  const handleUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (activePointerId.current !== null && activePointerId.current !== e.pointerId) return
    releaseCapture(e.currentTarget, e.pointerId)
    if (pressedAt.current !== null && Date.now() - pressedAt.current > HOLD_THRESHOLD_MS) {
      onStop()
    }
    pressedAt.current = null
    activePointerId.current = null
  }

  const handleCancel = (e: PointerEvent<HTMLButtonElement>) => {
    if (activePointerId.current !== null && activePointerId.current !== e.pointerId) return
    releaseCapture(e.currentTarget, e.pointerId)
    if (pressedAt.current !== null) {
      onStop()
    }
    pressedAt.current = null
    activePointerId.current = null
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (isListening) onStop()
      else onStart()
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <AnimatePresence>
          {isListening && (
            <>
              {[0, 0.5].map((delay) => (
                <motion.span
                  key={delay}
                  className="absolute inset-0 rounded-full bg-duo-blue/40"
                  initial={{ scale: 1, opacity: 0.6 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 1.2, delay }}
                />
              ))}
            </>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label={isListening ? 'Parar gravação' : 'Falar'}
          aria-pressed={isListening}
          disabled={disabled}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
          onKeyDown={handleKeyDown}
          onContextMenu={(e) => e.preventDefault()}
          whileTap={{ scale: 0.94 }}
          className={`relative flex h-24 w-24 touch-none items-center justify-center rounded-full ${
            disabled ? 'btn-disabled !rounded-full' : isListening ? 'btn-danger !rounded-full' : 'btn-blue !rounded-full'
          }`}
        >
          <Mic className="h-11 w-11" strokeWidth={2.5} />
        </motion.button>
      </div>
      <p className="text-sm font-bold text-duo-gray-dark">
        {isListening ? 'Ouvindo… toque para enviar' : 'Toque ou segure para falar'}
      </p>
    </div>
  )
}
