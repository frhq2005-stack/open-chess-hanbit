import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'
import { play, playMoveSound } from '../../chess/sounds'
import { uciArrow } from '../../board/shapes'
import { loadTraps, type Trap } from './trapsData'
import { buildTrapLesson } from './trapCourse'

type Mode = 'learn' | 'practice'

interface Step {
  san: string
  uci: string
  fenBefore: string
  fenAfter: string
  color: 'w' | 'b'
}

function buildSteps(sans: string[]): Step[] {
  const g = new Chess()
  const steps: Step[] = []
  for (const san of sans) {
    const fenBefore = g.fen()
    const color = g.turn()
    let m
    try { m = g.move(san) } catch { break }
    if (!m) break
    steps.push({ san: m.san, uci: m.from + m.to + (m.promotion ?? ''), fenBefore, fenAfter: g.fen(), color })
  }
  return steps
}

function sameMove(uci: string, step: Step) {
  return uci === step.uci || uci.slice(0, 4) === step.uci.slice(0, 4)
}

function MascotBubble({ text, label }: { text: string; label: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-raise p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-lg" aria-hidden>♞</div>
      <div className="min-w-0">
        <div className="text-[11px] font-bold uppercase tracking-wide text-fg-3">{label}</div>
        <p className="mt-0.5 text-sm leading-relaxed text-fg">{text}</p>
      </div>
    </div>
  )
}

export default function TrapLesson() {
  const { trapId } = useParams<{ trapId: string }>()
  const { t } = useTranslation()
  const [trap, setTrap] = useState<Trap | null>(null)
  const [all, setAll] = useState<Trap[] | null>(null)
  const [mode, setMode] = useState<Mode>('learn')
  const [showRefutation, setShowRefutation] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    loadTraps().then((list) => {
      setAll(list)
      setTrap(list.find((item) => item.id === trapId) ?? null)
    })
  }, [trapId])

  const lesson = useMemo(() => (trap ? buildTrapLesson(trap) : null), [trap])
  const sans = useMemo(() => (showRefutation && lesson?.refutation.length ? lesson.refutation : (lesson?.moves ?? [])), [showRefutation, lesson])
  const steps = useMemo(() => buildSteps(sans), [sans])

  const practiceSide = trap?.side ?? 'w'
  const step = steps[stepIdx]
  const prevStep = steps[stepIdx - 1]

  const clearTimer = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null } }
  useEffect(() => () => clearTimer(), [])
  useEffect(() => { setStepIdx(0); setWrong(null); setDone(false); clearTimer() }, [mode, showRefutation, trapId])

  useEffect(() => {
    clearTimer()
    if (done || !step) return
    if (step.color === practiceSide) return
    const delay = mode === 'learn' ? 650 : 450
    timer.current = window.setTimeout(() => {
      const g = new Chess(step.fenBefore)
      const m = g.move(step.san)
      if (m) playMoveSound(m)
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct') }
      else setStepIdx((i) => i + 1)
    }, delay)
    return clearTimer
  }, [stepIdx, mode, done, step, practiceSide, steps.length])

  const onMove = useCallback((from: string, to: string, promotion?: string) => {
    if (!step || step.color !== practiceSide || done) return
    const uci = from + to + (promotion ?? '')
    const g = new Chess(step.fenBefore)
    let m
    try { m = g.move({ from, to, promotion }) } catch { return }
    if (!m) return
    if (sameMove(uci, step)) {
      playMoveSound(m)
      setWrong(null)
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct') }
      else setStepIdx((i) => i + 1)
      return
    }
    play('wrong')
    setWrong(mode === 'practice' ? t('lessons.wrongMove', 'Not the right move. Try again.') : t('lessons.tryAgain', 'Try the move shown by the arrow.'))
  }, [step, practiceSide, done, stepIdx, steps.length, mode, t])

  if (!all) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>
  if (!trap || !lesson) return <div className="p-4 text-sm text-fg-2">{t('traps.notFound')}</div>

  const fen = step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen())
  const lastMove = prevStep ? [prevStep.uci.slice(0, 2), prevStep.uci.slice(2, 4)] as [string, string] : null
  const isUserTurn = !!step && step.color === practiceSide && !done
  const showArrow = mode === 'learn' && !!step && !done
  const shapes = showArrow && step ? [uciArrow(step.uci, 'green')] : []

  // explanation: use real trap data (why/refutation) at meaningful moments
  const isCritical = trap.criticalPly === stepIdx + 1
  const explanation = done
    ? (showRefutation ? (trap.refutation || t('traps.refutationDone', 'Refutation complete.')) : (trap.why || t('lessons.completed', 'Trap complete!')))
    : !step
      ? t('common.loading', 'Loading...')
      : isUserTurn
        ? (mode === 'learn'
            ? (isCritical ? trap.why : (showRefutation ? t('traps.findRefutation', 'Play the refutation move.') : t('traps.playTrapMove', 'Play the trap move shown.')))
            : (showRefutation ? t('traps.findRefutation', 'Find the refutation.') : t('traps.findTrapMove', 'Find the next move.')))
        : (mode === 'learn'
            ? (isCritical ? trap.why : (showRefutation ? t('traps.opponentContinues', 'Opponent continues...') : t('traps.opponentFalls', 'Opponent plays into the trap...')))
            : t('openings.opponentMove', 'Opponent plays...'))

  const restart = () => { clearTimer(); setStepIdx(0); setWrong(null); setDone(false) }

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <PageHeader title={trap.name} back="/traps" />
      <BoardLayout
        board={<Board fen={fen} orientation={trap.side === 'w' ? 'w' : 'b'} lastMove={lastMove} movable={isUserTurn ? (practiceSide === 'w' ? 'white' : 'black') : 'none'} onMove={onMove} shapes={shapes} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="flex items-center gap-2">
                <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${trap.side === 'w' ? 'bg-raise-2 text-fg' : 'bg-fg text-bg'}`}>
                  {trap.side === 'w' ? 'W' : 'B'}
                </span>
                <div className="text-sm font-bold">{trap.opening} <span className="text-fg-3">{trap.eco}</span></div>
              </div>
              <div className="mt-1 text-xs text-fg-3">
                {trap.side === 'w' ? t('common.white') : t('common.black')} · {trap.level} · {trap.result}
                {trap.materialDelta ? ` · ${trap.materialDelta}` : ''}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={`btn ${mode === 'learn' ? 'btn-primary' : ''}`} onClick={() => setMode('learn')}>{t('lessons.lesson', 'Learn')}</button>
                <button className={`btn ${mode === 'practice' ? 'btn-primary' : ''}`} onClick={() => setMode('practice')}>{t('lessons.practice', 'Practice')}</button>
                <button className="btn" onClick={restart}>{t('common.reset', 'Restart')}</button>
              </div>
            </Panel>

            <Panel className="p-4">
              <MascotBubble text={explanation} label={mode === 'learn' ? t('lessons.lesson', 'Learn') : t('lessons.practice', 'Practice')} />
              {wrong && <p className="mt-3 text-sm font-semibold text-bad">{wrong}</p>}

              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-fg-3">
                <span>{t('lessons.progress', 'Progress')}: {Math.min(stepIdx, steps.length)} / {steps.length}</span>
                <span>{showRefutation ? t('traps.refutation', 'Refutation') : t('traps.title', 'Trap')}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raise-2">
                <div className="h-full rounded-full bg-accent-mark transition-all" style={{ width: `${steps.length ? (Math.min(stepIdx, steps.length) / steps.length) * 100 : 0}%` }} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {lesson.refutation.length > 0 && (
                  <button className={`btn ${showRefutation ? 'btn-primary' : ''}`} onClick={() => { setShowRefutation((v) => !v); }}>
                    {t('traps.refutation', 'Refutation')}
                  </button>
                )}
                {done && <button className="btn btn-primary" onClick={restart}>{t('common.again', 'Again')}</button>}
              </div>
            </Panel>

            <div className="text-xs text-fg-3">
              {mode === 'learn' ? t('openings.learnHint', 'Follow the arrows and play the moves for your side.') : t('openings.practiceHint', 'Play the correct moves. Opponent replies automatically.')}
            </div>
          </div>
        }
      />
    </div>
  )
}
