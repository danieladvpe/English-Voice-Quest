import { useEffect, useState, type FormEvent } from 'react'
import { m, AnimatePresence } from 'framer-motion'
import { Keyboard, Mic, MicOff, Send, ShieldCheck } from 'lucide-react'
import type { SpeakingExercise as SpeakingEx } from '../../types'
import { useSpeech } from '../../hooks/useSpeech'
import { compareSpeech, type WordResult } from '../../lib/compare'
import { sfx } from '../../lib/sounds'
import { AudioButtons } from '../AudioButtons'
import { MicButton } from '../MicButton'
import { ExerciseFooter, ExerciseTitle, type ExerciseProps } from './shared'

const MAX_ATTEMPTS = 2
const MIC_OPEN_DELAY_MS = 150
const MIC_PRIVACY_ACK_KEY = 'speakquest:mic-privacy-ack:v1'

function hasMicPrivacyAck(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MIC_PRIVACY_ACK_KEY) === '1'
  } catch {
    return false
  }
}

function saveMicPrivacyAck(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(MIC_PRIVACY_ACK_KEY, '1')
  } catch {
    /* ignore */
  }
}

/** Modo Speaking (Pronúncia & Shadowing) com fallback jogável por digitação. */
export function SpeakingExercise({ exercise, onAnswer, locked }: ExerciseProps<SpeakingEx>) {
  const speech = useSpeech()
  const [words, setWords] = useState<WordResult[] | null>(null)
  const [heard, setHeard] = useState('')
  const [attempts, setAttempts] = useState(0)
  const threshold = exercise.passThreshold ?? 0.7

  useEffect(() => {
    const t = setTimeout(() => void speech.speak(exercise.text, 1), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id])

  const evaluateAlternatives = (alternatives: string[]) => {
    if (locked || alternatives.length === 0) return
    const best = alternatives
      .map((alt) => ({ alt, ...compareSpeech(exercise.text, alt) }))
      .sort((a, b) => b.score - a.score)[0]
    setWords(best.words)
    setHeard(best.alt)
    const n = attempts + 1
    setAttempts(n)

    if (best.score >= threshold) {
      onAnswer({ status: 'correct', note: `Precisão: ${Math.round(best.score * 100)}%` })
    } else if (n >= MAX_ATTEMPTS) {
      onAnswer({ status: 'wrong', correctAnswer: exercise.text, note: `Sua resposta: “${best.alt}”` })
    } else {
      sfx.wrong()
    }
  }

  const record = async () => {
    speech.cancel()
    sfx.micOn()
    const result = await speech.listen({ delayMs: MIC_OPEN_DELAY_MS })
    if (!result) return
    evaluateAlternatives(result.alternatives)
  }

  const submitTyped = (text: string) => {
    sfx.tap()
    evaluateAlternatives([text])
  }

  const missed = words?.filter((w) => !w.correct).length ?? 0

  return (
    <div className="flex flex-col gap-8">
      <ExerciseTitle>Fale esta frase</ExerciseTitle>

      <div className="flex items-center gap-4">
        <AudioButtons size="sm" isSpeaking={speech.isSpeaking} onPlay={(rate) => void speech.speak(exercise.text, rate)} />
        <div className="relative flex-1 rounded-2xl border-2 border-duo-gray px-4 py-3">
          <p className="flex flex-wrap gap-x-2 gap-y-1 text-2xl font-bold">
            {(words ?? exercise.text.split(' ').map((display) => ({ display, correct: true }))).map((w, i) => (
              <m.span
                key={`${i}-${w.display}-${attempts}`}
                initial={words ? { y: -6, opacity: 0 } : false}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.06 }}
                className={
                  !words
                    ? 'text-duo-text'
                    : w.correct
                      ? 'text-duo-green'
                      : 'text-duo-red underline decoration-wavy decoration-2 underline-offset-4'
                }
              >
                {w.display}
              </m.span>
            ))}
          </p>
          <p className="mt-1 text-sm font-semibold text-duo-gray-dark">{exercise.translation}</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {words && !locked && missed > 0 && (
          <m.div
            key={attempts}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl bg-duo-red/10 px-4 py-3 text-center font-bold text-duo-red-dark"
          >
            Quase! Repita as palavras em vermelho. ({attempts}/{MAX_ATTEMPTS})
            {heard && <span className="mt-1 block text-sm font-semibold opacity-80">Captado: “{heard}”</span>}
          </m.div>
        )}
      </AnimatePresence>

      <SpeechArea
        speech={speech}
        locked={locked}
        onStart={record}
        onSubmitText={submitTyped}
        placeholder="Digite a frase em inglês..."
        onSkip={() => onAnswer({ status: 'skipped', correctAnswer: exercise.text })}
      />
    </div>
  )
}

/** Área do microfone + fallback jogável por digitação + rodapé "Não posso falar agora". Reutilizada no Roleplay. */
export function SpeechArea({
  speech,
  locked,
  onStart,
  onSubmitText,
  onSkip,
  placeholder = 'Digite sua resposta em inglês...',
}: {
  speech: ReturnType<typeof useSpeech>
  locked: boolean
  onStart: () => void
  onSubmitText: (text: string) => void
  onSkip: () => void
  placeholder?: string
}) {
  const [typingMode, setTypingMode] = useState(() => !speech.sttSupported)
  const [typedText, setTypedText] = useState('')
  const [privacyAck, setPrivacyAck] = useState(() => hasMicPrivacyAck())

  const useTyping = !speech.sttSupported || typingMode

  const acknowledgePrivacy = () => {
    saveMicPrivacyAck()
    setPrivacyAck(true)
  }

  const handleMicStart = () => {
    if (!privacyAck) acknowledgePrivacy()
    onStart()
  }

  const switchToTyping = () => {
    sfx.tap()
    speech.cancel()
    speech.clearError()
    setTypingMode(true)
  }

  const switchToMic = () => {
    sfx.tap()
    speech.clearError()
    setTypingMode(false)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const clean = typedText.trim()
    if (locked || !clean) return
    onSubmitText(clean)
    setTypedText('')
  }

  return (
    <>
      <div className="flex flex-col items-center gap-4 pb-4">
        {useTyping ? (
          <div className="w-full max-w-lg space-y-3">
            {!speech.sttSupported && (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-duo-gray/40 px-4 py-2.5 text-center text-sm font-semibold text-duo-text">
                <MicOff className="h-4 w-4 shrink-0 text-duo-gray-dark" />
                <span>Microfone indisponível neste navegador — responda digitando abaixo.</span>
              </div>
            )}
            <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                lang="en"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                disabled={locked}
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.stopPropagation()
                }}
                placeholder={placeholder}
                aria-label={placeholder}
                className="flex-1 rounded-2xl border-2 border-duo-gray bg-white px-4 py-3 text-base font-bold text-duo-text focus:border-duo-blue focus:outline-none disabled:bg-gray-100"
              />
              <button
                type="submit"
                disabled={locked || !typedText.trim()}
                className={`${!typedText.trim() || locked ? 'btn-disabled' : 'btn-primary'} flex items-center justify-center gap-2 px-6 py-3`}
              >
                <Send className="h-4 w-4" />
                Verificar
              </button>
            </form>
            {speech.sttSupported && !locked && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={switchToMic}
                  className="inline-flex items-center gap-1.5 text-sm font-extrabold text-duo-blue hover:underline"
                >
                  <Mic className="h-4 w-4" />
                  Voltar para o microfone
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {!privacyAck && !locked && (
              <div
                role="note"
                className="flex max-w-lg items-start gap-2.5 rounded-2xl border-2 border-duo-blue/30 bg-duo-blue/5 px-3.5 py-2.5 text-left text-xs font-semibold text-duo-text"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-duo-blue-dark" aria-hidden />
                <div className="flex-1">
                  <p>
                    <strong>Privacidade de voz:</strong> ao ativar o microfone, o navegador envia o áudio ao serviço de
                    reconhecimento de voz do sistema apenas para transcrição. O SpeakQuest não grava nem armazena seu áudio.
                  </p>
                  <button
                    type="button"
                    onClick={acknowledgePrivacy}
                    className="mt-1.5 font-extrabold text-duo-blue-dark hover:underline"
                  >
                    Entendi
                  </button>
                </div>
              </div>
            )}
            <MicButton isListening={speech.isListening} disabled={locked} onStart={handleMicStart} onStop={speech.stopListening} />
            <div className="min-h-[1.75rem] text-center text-lg font-semibold text-duo-blue-dark" aria-live="polite">
              {speech.isListening && (speech.interim ? `“${speech.interim}”` : '…')}
            </div>
            {speech.errorMessage && (
              <div
                role="alert"
                aria-live="polite"
                className="flex flex-col items-center gap-2 rounded-2xl border-2 border-duo-red/30 bg-duo-red/5 px-4 py-3 text-center"
              >
                <p className="text-sm font-bold text-duo-red-dark">{speech.errorMessage}</p>
                {!locked && (
                  <button
                    type="button"
                    onClick={switchToTyping}
                    className="btn-blue flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <Keyboard className="h-4 w-4" />
                    Responder digitando
                  </button>
                )}
              </div>
            )}
            {!speech.errorMessage && !locked && (
              <button
                type="button"
                onClick={switchToTyping}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-duo-gray-dark hover:text-duo-blue"
              >
                <Keyboard className="h-3.5 w-3.5" />
                Prefiro digitar
              </button>
            )}
          </>
        )}
      </div>

      <ExerciseFooter>
        <button type="button" disabled={locked} onClick={onSkip} className="btn-ghost w-full px-6 py-3.5 sm:w-auto">
          Não posso falar agora
        </button>
      </ExerciseFooter>
    </>
  )
}
