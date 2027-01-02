import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardShell, useSheet } from '../../ui/BoardShell'
import { Segmented } from '../../ui/kit'
import { ArrowCounterClockwise, Info } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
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

function MascotBubble({ text, label, tone = 'normal', compact = false, showExpand = false, onExpandToggle }: { text: string; label: string; tone?: 'normal' | 'warn'; compact?: boolean; showExpand?: boolean; onExpandToggle?: () => void }) {
  // If expand is shown and text is long, truncate with "Read more"
  const displayText = showExpand ? text : (text.length > 200 ? (text.substring(0, 200) + '...') : text);
  const expandLabel = showExpand ? 'Less' : 'More';
  return (
    <div className={`flex items-start ${compact ? 'gap-2 p-2' : 'gap-3 p-3'} rounded-xl border shadow-sm ${tone === 'warn' ? 'border-danger/40 bg-danger/5' : 'border-line bg-panel'}`}>
      <div className={`flex ${compact ? 'h-8 w-8 text-base' : 'h-11 w-11 text-xl'} shrink-0 items-center justify-center rounded-full ${tone === 'warn' ? 'bg-danger/20 text-danger' : 'bg-accent text-bg'}`} aria-hidden>♞</div>
      <div className="min-w-0">
        <div className={`font-bold uppercase tracking-wide ${compact ? 'text-[10px]' : 'text-[11px]'} ${tone === 'warn' ? 'text-danger' : 'text-accent-mark'}`}>{label}</div>
        <p className={`mt-0.5 font-medium text-fg ${compact ? 'text-sm leading-5' : 'text-[15px] leading-snug'}`} onClick={onExpandToggle}>
          {displayText}
          {showExpand && <span className="text-xs text-fg-3 ml-2 cursor-pointer">{expandLabel}</span>}
        </p>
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

  const openNotes = () => {
    sheetApi.open(
      t('traps.whyTitle', 'Why this works'),
      <div className="space-y-3 text-sm text-fg-2">
        <p className="font-semibold text-fg">{trap.name} · {trap.opening}</p>
        {trap.why && <p>{trap.why}</p>}
        {trap.refutation && <><p className="font-semibold text-fg">{t('traps.refutation', 'Refutation')}</p><p>{trap.refutation}</p></>}
        <p className="text-xs text-fg-3">
          {t('traps.yourSide', 'Your side')}: {userColor === 'w' ? t('common.white') : t('common.black')}{' '}
          ({lessonMode === 'refute' ? t('traps.defendingSide', 'defending side') : t('traps.settingTrap', 'setting the trap')})
        </p>
      </div>,
    )
  }

  const strip = (
    <div className="px-1 py-1">
      <MascotBubble
        text={wrong ?? refuteWarning ?? explanation}
        label={lessonMode === 'refute' ? t('traps.refuteMode', 'Refute') : t('traps.learnTrap', 'Learn the trap')}
        tone={wrong || refuteWarning ? 'warn' : 'normal'}
        compact
      />
    </div>
  )

  const context = (
    <div className="flex items-center gap-3 py-1">
      <div className="flex min-w-0 flex-1 gap-1" aria-hidden="true">
        {steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < stepIdx || done ? 'bg-accent' : 'bg-raise-2'}`} />
        ))}
      </div>
      <span className="tabular shrink-0 text-xs font-semibold text-fg-3">
        {done ? t('lessons.completed', 'Done') : t('lessons.step', { n: Math.min(stepIdx + 1, steps.length), total: steps.length })}
      </span>
      <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-fg-2" title={userColor === 'w' ? t('common.white') : t('common.black')}>
        <span className="flex" aria-hidden="true"><PieceIcon piece="k" color={userColor} size={16} /></span>
        <span className="hidden min-[360px]:inline">{userColor === 'w' ? t('common.white') : t('common.black')}</span>
      </span>
    </div>
  )

  const headerRight = (
    <div className="mr-1 flex items-center gap-1">
      <button type="button" className="btn btn-ghost btn-icon !min-h-10 !min-w-10" onClick={restart} aria-label={t('common.retry', 'Retry')} title={t('common.retry', 'Retry')}>
        <ArrowCounterClockwise size={20} weight="bold" />
      </button>
      <button type="button" className="btn btn-ghost btn-icon !min-h-10 !min-w-10" onClick={openNotes} aria-label={t('common.notes', 'Notes')} title={t('common.notes', 'Notes')}>
        <Info size={20} weight="bold" />
      </button>
    </div>
  )

  const actions = (
    <div className="grid gap-2">
      <Segmented
        label={t('traps.lessonMode', 'Lesson mode')}
        value={lessonMode}
        onChange={setLessonMode}
        options={[
          { value: 'learn_trap', label: t('traps.learnTrap', 'Learn the trap') },
          { value: 'refute', label: t('traps.refuteMode', 'Refute') },
        ]}
      />
      <Segmented
        label={t('lessons.practiceLabel', 'Practice')}
        value={stepMode}
        onChange={setStepMode}
        options={[
          { value: 'learn', label: t('lessons.lesson', 'Learn') },
          { value: 'practice', label: t('lessons.practiceLabel', 'Practice') },
        ]}
      />
      {done && stepMode === 'learn' && (
        <button type="button" className="btn btn-primary w-full" onClick={() => setStepMode('practice')}>
          {t('traps.practiceNow', 'Now try it without arrows')}
        </button>
      )}
    </div>
  )

  return (
    <BoardShell
      title={trap.name}
      sub={trap.opening}
      back="/openings?tab=traps"
      headerRight={headerRight}
      strip={strip}
      board={synced ? <Board fen={fen} orientation={orientation === 'w' ? 'white' : 'black'} lastMove={lastMove} shapes={shapes} highlights={highlightSquares.length ? new Map(highlightSquares.map(sq => [sq, 'rgba(255,200,0,0.35)'])) : undefined} movable={isUserTurn ? (userColor === 'w' ? 'white' : 'black') : 'none'} onMove={onMove} /> : <div className="aspect-square w-full rounded-xl bg-panel-2" />}
      context={context}
      actions={actions}
      sheet={sheetApi.sheet}
      onSheetClose={sheetApi.close}
    />
  )
}
