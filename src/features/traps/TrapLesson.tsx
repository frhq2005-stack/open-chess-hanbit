import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardShell, useSheet } from '../../ui/BoardShell'
import { play, playMoveSound } from '../../chess/sounds'
import { uciArrow } from '../../board/shapes'
import { loadTraps, type Trap } from './trapsData'
import { buildTrapLesson, trapUserColor, type TrapLessonMode } from './trapCourse'
import { recordSrsResult } from '../../srs/scheduler'

type StepMode = 'learn' | 'practice'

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

function MascotBubble({ text, label, tone = 'normal' }: { text: string; label: string; tone?: 'normal' | 'warn' }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3 shadow-sm ${tone === 'warn' ? 'border-danger/40 bg-danger/5' : 'border-line bg-panel'}`}>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ${tone === 'warn' ? 'bg-danger/20 text-danger' : 'bg-accent text-bg'}`} aria-hidden>♞</div>
      <div className="min-w-0">
        <div className={`text-[11px] font-bold uppercase tracking-wide ${tone === 'warn' ? 'text-danger' : 'text-accent-mark'}`}>{label}</div>
        <p className="mt-0.5 text-[15px] font-medium leading-snug text-fg">{text}</p>
      </div>
    </div>
  )
}

export default function TrapLesson() {
  const { trapId } = useParams<{ trapId: string }>()
  const { t } = useTranslation()
  const [trap, setTrap] = useState<Trap | null>(null)
  const [all, setAll] = useState<Trap[] | null>(null)
  const [lessonMode, setLessonMode] = useState<TrapLessonMode>('learn_trap')
  const [stepMode, setStepMode] = useState<StepMode>('learn')
  const [stepIdx, setStepIdx] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const recorded = useRef(false)
  const timer = useRef<number | null>(null)
  const sheetApi = useSheet()

  useEffect(() => {
    loadTraps().then((list) => {
      setAll(list)
      setTrap(list.find((item) => item.id === trapId) ?? null)
    })
  }, [trapId])

  const lesson = useMemo(() => (trap ? buildTrapLesson(trap) : null), [trap])
  const sans = useMemo(() => {
    if (!lesson) return []
    if (lessonMode === 'refute') return lesson.refutation.length ? lesson.refutation : lesson.moves
    return lesson.moves
  }, [lessonMode, lesson])
  const steps = useMemo(() => buildSteps(sans), [sans])

  const userColor = trap ? trapUserColor(trap, lessonMode) : 'w'
  const orientation = userColor
  const step = steps[stepIdx]
  const prevStep = steps[stepIdx - 1]

  const clearTimer = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null } }
  useEffect(() => () => clearTimer(), [])
  useEffect(() => { recorded.current=false; setStepIdx(0); setWrong(null); setDone(false); clearTimer() }, [stepMode, lessonMode, trapId])

  useEffect(() => {
    clearTimer()
    if (done || !step) return
    if (step.color === userColor) return
    const delay = stepMode === 'learn' ? 650 : 450
    timer.current = window.setTimeout(() => {
      const g = new Chess(step.fenBefore)
      const m = g.move(step.san)
      if (m) playMoveSound(m)
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct'); if(!recorded.current){recorded.current=true; void recordSrsResult('trap', trap?.id ?? 'trap', true, Date.now(), { trapId: trap?.id }).catch(()=>{})} }
      else setStepIdx((i) => i + 1)
    }, delay)
    return clearTimer
  }, [stepIdx, stepMode, done, step, userColor, steps.length, trap?.id])

  const onMove = useCallback((from: string, to: string, promotion?: string) => {
    if (!step || step.color !== userColor || done) return
    const uci = from + to + (promotion ?? '')
    const g = new Chess(step.fenBefore)
    let m
    try { m = g.move({ from, to, promotion }) } catch { return }
    if (!m) return
    if (sameMove(uci, step)) {
      playMoveSound(m)
      setWrong(null)
      void recordSrsResult('trap', `${trap?.id ?? 'trap'}:${stepIdx}:${step.uci}`, true, Date.now(), { trapId: trap?.id }).catch(() => {})
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct'); if(!recorded.current){recorded.current=true; void recordSrsResult('trap', trap?.id ?? 'trap', true, Date.now(), { trapId: trap?.id }).catch(()=>{})} }
      else setStepIdx((i) => i + 1)
      return
    }
    play('wrong')
    void recordSrsResult('trap', `${trap?.id ?? 'trap'}:${stepIdx}:${step.uci}`, false, Date.now(), { trapId: trap?.id }).catch(() => {})
    setWrong(stepMode === 'practice' ? t('lessons.wrongMove', 'Not the right move. Try again.') : t('lessons.tryAgain', 'Try the move shown by the arrow.'))
  }, [step, userColor, done, stepIdx, steps.length, stepMode, t, trap?.id])

  const [spotlightOff, setSpotlightOff] = useState(false)
  useEffect(() => { setSpotlightOff(false) }, [stepIdx, stepMode, lessonMode, trapId])

  if (!all) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>
  if (!trap || !lesson) return <div className="p-4 text-sm text-fg-2">{t('traps.notFound')}</div>

  const fen = done && step ? step.fenAfter : step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen())
  const lastMove = done && step ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] as [string, string] : prevStep ? [prevStep.uci.slice(0, 2), prevStep.uci.slice(2, 4)] as [string, string] : null
  const isUserTurn = !!step && step.color === userColor && !done
  const showArrow = stepMode === 'learn' && !!step && !done
  const shapes = showArrow && step ? [uciArrow(step.uci, 'green')] : []
  const highlightSquares = !spotlightOff && stepMode === 'learn' && step ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] : []

  const criticalPly = trap.criticalPly ?? -1
  const isCritical = criticalPly === stepIdx + 1
  const refuteWarning = lessonMode === 'refute' && !done && isCritical
    ? t('traps.refuteWarning', "Watch out! They're trying a trap here—find the safe reply.")
    : null

  const explanation = done
    ? (lessonMode === 'refute' ? (trap.refutation || t('traps.refutationDone', 'Refutation complete.')) : (trap.why || t('lessons.completed', 'Trap complete!')))
    : !step
      ? t('common.loading', 'Loading...')
      : isUserTurn
        ? (lessonMode === 'refute'
            ? (isCritical ? t('traps.findRefutation', 'Play the refutation move.') : t('traps.playSafeMove', 'Play the safe move shown.'))
            : (stepMode === 'learn' ? (isCritical ? trap.why : t('traps.playTrapMove', 'Play the trap move shown.')) : t('traps.findTrapMove', 'Find the next move.')))
        : (lessonMode === 'refute'
            ? t('traps.opponentTrapAttempt', 'Opponent tries the trap idea...')
            : (stepMode === 'learn' ? (isCritical ? trap.why : t('traps.opponentFalls', 'Opponent plays into the trap...')) : t('openings.opponentMove', 'Opponent plays...')))

  const restart = () => { clearTimer(); setStepIdx(0); setWrong(null); setDone(false) }

  // State-sync guard: fen/lastMove/arrow/stepIndex must belong to the current trap+mode.
  const expectedFen = done && step ? step.fenAfter : step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen())
  const synced = fen === expectedFen
    && stepIdx >= 0
    && stepIdx <= steps.length
    && orientation === userColor
    && (!lastMove || (!!prevStep || done) && lastMove[0].length === 2 && lastMove[1].length === 2)
    && (!showArrow || (!!step && shapes.length === 1 && shapes[0].orig === step.uci.slice(0, 2) && shapes[0].dest === step.uci.slice(2, 4)))

  const strip = (
    <div className="grid gap-1.5 px-2 py-1 min-h-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className="min-w-0 flex-1 truncate text-xs font-bold text-fg-2">{trap.name}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${userColor==='w' ? 'bg-raise border border-line text-fg' : 'bg-fg text-bg'}`}>{lessonMode === 'refute' ? t('traps.refuteMode', 'Refute') : t('traps.learnTrap', 'Learn trap')}</span>
      </div>
      {refuteWarning && <div className="rounded-lg border border-danger/40 bg-danger/5 px-2 py-1.5 text-xs font-semibold text-danger">{refuteWarning}</div>}
      <MascotBubble text={explanation} label={lessonMode === 'refute' ? t('traps.refuteMode', 'Refute') : t('traps.learnTrap', 'Learn the trap')} tone={refuteWarning ? 'warn' : 'normal'} />
    </div>
  )

  const context = (
    <div className="flex items-center gap-2 px-2 py-1 text-xs text-fg-3">
      <span className="min-w-0 flex-1 truncate">{done ? t('lessons.completed', 'Done') : t('lessons.step', { n: Math.min(stepIdx + 1, steps.length), total: steps.length })}</span>
      {wrong && <span className="shrink-0 font-semibold text-bad">{wrong}</span>}
    </div>
  )

  const actions = (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('traps.lessonMode', 'Lesson mode')}>
        <button
          className={`btn !min-w-0 px-2 text-sm ${lessonMode === 'learn_trap' ? 'ring-2 ring-accent' : ''}`}
          aria-pressed={lessonMode === 'learn_trap'}
          onClick={() => setLessonMode('learn_trap')}
        >{t('traps.learnTrap', 'Learn the trap')}</button>
        <button
          className={`btn !min-w-0 px-2 text-sm ${lessonMode === 'refute' ? 'ring-2 ring-accent' : ''}`}
          aria-pressed={lessonMode === 'refute'}
          onClick={() => setLessonMode('refute')}
        >{t('traps.refuteMode', 'Refute')}</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          className={`btn !min-w-0 px-2 text-sm ${stepMode === 'practice' ? 'ring-2 ring-accent' : ''}`}
          aria-pressed={stepMode === 'practice'}
          onClick={() => setStepMode((mode) => mode === 'practice' ? 'learn' : 'practice')}
        >{stepMode === 'practice' ? t('lessons.practiceLabel', 'Practice') : t('lessons.lesson', 'Learn')}</button>
        <button
          className="btn !min-w-0 px-2 text-sm"
          onClick={() => sheetApi.open(t('traps.whyTitle', 'Why this works'), <div className="space-y-3 text-sm text-fg-2"><p className="font-semibold text-fg">{trap.name}</p><p>{trap.why}</p>{trap.refutation && <><p className="font-semibold text-fg">{t('traps.refutation', 'Refutation')}</p><p>{trap.refutation}</p></>}<p className="text-xs text-fg-3">{t('traps.yourSide', 'Your side')}: {userColor === 'w' ? t('common.white') : t('common.black')} ({lessonMode === 'refute' ? t('traps.defendingSide', 'defending side') : t('traps.settingTrap', 'setting the trap')})</p></div>)}
        >{t('common.notes', 'Notes')}</button>
      </div>
      {done && <button className="btn btn-secondary w-full" onClick={restart}>{t('common.retry', 'Retry')}</button>}
    </div>
  )

  return (
    <BoardShell
      title={trap.opening}
      back="/openings"
      strip={strip}
      stripClassName="board-shell__strip--stable"
      board={synced ? <Board fen={fen} orientation={orientation === 'w' ? 'white' : 'black'} lastMove={lastMove} shapes={shapes} highlights={highlightSquares.length ? new Map(highlightSquares.map(sq => [sq, 'rgba(255,200,0,0.35)'])) : undefined} movable={isUserTurn ? (userColor === 'w' ? 'white' : 'black') : 'none'} onMove={onMove} /> : <div className="aspect-square w-full rounded-xl bg-panel-2" />}
      context={context}
      actions={actions}
      sheet={sheetApi.sheet}
      onSheetClose={sheetApi.close}
    />
  )
}
