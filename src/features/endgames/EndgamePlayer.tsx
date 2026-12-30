import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { LessonLayout } from '../../ui/LessonLayout'
import { toast } from '../../ui/kit'
import { NotFound } from '../../ui/NotFound'
import { useSettings } from '../../settings'
import { fenTurn, parseUci, playUci } from '../../chess/util'
import { play, playMoveSound } from '../../chess/sounds'
import { sharedEngine } from '../../engine/engine'
import { localize } from '../../i18n/content'
import { usePuzzle, type PuzzleStatus } from '../puzzles/usePuzzle'
import { ENDGAMES, type EndgameStep } from './endgamesData'
import { recordSrsResult } from '../../srs/scheduler'

type State = 'playing' | 'wrong' | 'stepDone' | 'failed' | 'thinking'
type Mode = 'learn' | 'practice'
/** An engine score below this (centipawns, for the attacker) means a held draw is really held. */
const HOLD_MARGIN = 150

function puzzleState(status: PuzzleStatus): State {
  if (status === 'wrong') return 'wrong'
  if (status === 'solved' || status === 'failed') return 'stepDone'
  return 'playing'
}

function MascotBubble({ text, label }: { text: string; label: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-panel p-3 shadow-sm">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-xl text-bg" aria-hidden>♞</div>
      <div className="min-w-0">
        <div className="text-[11px] font-bold uppercase tracking-wide text-accent-mark">{label}</div>
        <p className="mt-0.5 text-[15px] font-medium leading-snug text-fg">{text}</p>
      </div>
    </div>
  )
}

/** One endgame lesson, or one of its levels (`?level=N`), step by step on the board. */
export default function EndgamePlayer() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const lesson = ENDGAMES.find((l) => l.id === id)
  const levelN = Number(params.get('level') ?? 0)
  const level = lesson?.levels.find((l) => l.n === levelN)
  const steps: EndgameStep[] = level ? level.steps : (lesson?.lesson ?? [])
  const [stepIdx, setStepIdx] = useState(0)
  const [finished, setFinished] = useState(false)
  const [mode, setMode] = useState<Mode>('learn')
  const step = steps[stepIdx]
  const [attempt, setAttempt] = useState(0)
  const round = useRef(0)
  useEffect(() => () => { round.current++ }, [stepIdx, attempt])
  const chess = useRef(new Chess())
  const [fen, setFen] = useState(step?.fen ?? '')
  const [lastMove, setLastMove] = useState<[string, string] | null>(null)
  const [practiceState, setState] = useState<State>('playing')
  const [highlights, setHighlights] = useState<Map<string, string> | undefined>()
  const hinted = useRef(false)
  const [spotlightOff, setSpotlightOff] = useState(false)

  const solver = step ? fenTurn(step.fen) : 'w'

  useEffect(() => {
    if (!step) return
    chess.current = new Chess(step.fen)
    setFen(step.fen)
    setLastMove(null)
    setHighlights(undefined)
    setState('playing')
    hinted.current = false
    if (step.kind === 'practice') void sharedEngine().newGame()
  }, [step, attempt])

  const stepComplete = () => {
    play('correct')
    setState('stepDone')
    void recordSrsResult('endgame', `${lesson?.id ?? 'endgame'}:${stepIdx}`, true).catch(() => {})
  }

  const line = useMemo(() => {
    void attempt
    return step?.kind === 'puzzle' ? { fen: step.fen, moves: step.moves, also: step.also } : null
  }, [step, attempt])
  const pz = usePuzzle(line, { setupMove: false })
  const state: State = line ? puzzleState(pz.status) : practiceState
  const board = line ? pz : { fen, lastMove, highlights }
  const stepHighlights = useMemo(() => {
    const base = new Map<string, string>(board.highlights ?? [])
    if (step?.kind === 'puzzle' && step.highlights) {
      for (const [sq, col] of Object.entries(step.highlights)) if (!base.has(sq)) base.set(sq, col)
    }
    return base.size ? base : undefined
  }, [board.highlights, step])
  const stepShapes = useMemo(() => (step?.kind === 'puzzle' && step.arrows?.length ? step.arrows as any : undefined), [step])

  const engineReply = async () => {
    if (!step || step.kind !== 'practice') return
    setState('thinking')
    const mine = round.current
    try {
      await engineMove(step, mine)
    } catch {
      if (mine !== round.current) return
      toast(t('common.error'), 'error')
      setState('failed')
    }
  }

  const engineMove = async (step: Extract<EndgameStep, { kind: 'practice' }>, mine: number) => {
    const r = await sharedEngine().search(chess.current.fen(), { movetime: 350 })
    if (!r.bestmove || mine !== round.current) return
    const m = playUci(chess.current, r.bestmove)
    if (m) {
      playMoveSound(m)
      setLastMove([m.from, m.to])
      setFen(chess.current.fen())
    }
    if (chess.current.isGameOver()) {
      if (step.goal === 'draw' && !chess.current.isCheckmate()) return stepComplete()
      play('wrong')
      setState('failed')
      return
    }
    if (step.goal === 'promote' && !chess.current.board().some((row) => row.some((sq) => sq?.type === 'p' && sq.color === solver))) {
      play('wrong')
      setState('failed')
      return
    }
    if (step.goal === 'draw' && step.hold && Math.ceil(chess.current.history().length / 2) >= step.hold) {
      const check = await sharedEngine().search(chess.current.fen(), { depth: 16 })
      if (mine !== round.current) return
      const score = check.lines[0]?.score
      const sign = solver === 'w' ? -1 : 1
      const attackerWins = score && (score.mate !== undefined ? score.mate * sign > 0 : (score.cp ?? 0) * sign > HOLD_MARGIN)
      if (score && !attackerWins) return stepComplete()
    }
    setState('playing')
  }

  const onMove = (from: string, to: string, promotion?: string) => {
    if (!step || state !== 'playing') return
    if (step.kind === 'puzzle') return pz.onMove(from, to, promotion)
    const m = playUci(chess.current, from + to + (promotion ?? ''))
    if (!m) return
    setHighlights(undefined)
    playMoveSound(m)
    setLastMove([m.from, m.to])
    setFen(chess.current.fen())
    if (chess.current.isCheckmate()) return stepComplete()
    if (chess.current.isGameOver()) {
      if (step.goal === 'draw') return stepComplete()
      play('wrong')
      return setState('failed')
    }
    if (step.goal === 'promote' && m.promotion === 'q' && !chess.current.moves({ verbose: true }).some((x) => x.to === m.to)) return stepComplete()
    void engineReply()
  }
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove
  const boardMove = useCallback((from: string, to: string, promotion?: string) => onMoveRef.current(from, to, promotion), [])

  const hint = useCallback(() => {
    if (!step || state !== 'playing') return
    if (step.kind === 'puzzle') {
      pz.hint()
    } else {
      const asked = chess.current.fen()
      const mine = round.current
      void sharedEngine()
        .search(asked, { depth: 14 })
        .then((r) => {
          if (r.bestmove && mine === round.current && chess.current.fen() === asked) setHighlights(new Map([[parseUci(r.bestmove).from, 'hint-from']]))
        })
        .catch(() => undefined)
    }
  }, [step, state, pz])

  useEffect(() => { setSpotlightOff(false) }, [stepIdx, attempt, mode])

  // Learn mode: show a hint automatically once per step attempt.
  useEffect(() => {
    if (mode !== 'learn' || !step || state !== 'playing' || hinted.current) return
    hinted.current = true
    const id = window.setTimeout(() => hint(), 350)
    return () => window.clearTimeout(id)
  }, [mode, step, state, attempt, stepIdx, hint])

  const spotlightSquares = useMemo(() => {
    if (spotlightOff || mode !== 'learn' || !step) return null
    if (step.kind === 'puzzle' && step.moves?.[0]) {
      const u = step.moves[0]
      return [u.slice(0, 2), u.slice(2, 4)]
    }
    return null
  }, [spotlightOff, mode, step])

  if (!lesson || !step) {
    return (
      <NotFound
        title={t('endgames.notFound')}
        action={
          <Link to="/endgames" className="btn btn-primary">
            {t('endgames.title')}
          </Link>
        }
      />
    )
  }

  const next = () => {
    if (stepIdx < steps.length - 1) setStepIdx((s) => s + 1)
    else setFinished(true)
  }
  const cleanStep = pz.status === 'solved'
  const heading = level ? localize(level.name, lang, `endgames.${lesson.id}.${level.id}`) : localize(lesson.title, lang, `endgames.${lesson.id}.title`)

  const prompt = finished
    ? t('endgames.completed')
    : localize(step.text, lang, `endgames.${lesson.id}.text`)

  const showLessonInfo = !level && stepIdx === 0 && !finished
  const comment = (
    <div className="grid gap-2">
      <MascotBubble text={prompt} label={mode === 'learn' ? t('lessons.lesson', 'Learn') : t('lessons.practice', 'Practice')} />
      {state === 'wrong' && <p className="text-sm font-semibold text-bad">{t('puzzles.incorrect')}{step?.kind === 'puzzle' && step.explain ? ` ${localize(step.explain, lang, '')}` : ''}</p>}
      {state === 'failed' && <p className="text-sm font-semibold text-bad">{t('lessons.failure')}</p>}
      {state === 'stepDone' && <p className="text-sm font-semibold text-good">{step.kind === 'practice' ? t('lessons.success') : cleanStep ? t('lessons.wellDone') : t('lessons.stepDone')}</p>}
      {state === 'stepDone' && step?.kind === 'puzzle' && step.replySay && <p className="text-sm text-fg-2">{localize(step.replySay, lang, '')}</p>}
      {step.kind === 'practice' && !finished && (
        <p className="text-xs text-fg-3">{t('lessons.practice')} · {t('lessons.practiceGoal', { goal: t(`endgames.goal.${step.goal}`) })}</p>
      )}
      {showLessonInfo && lesson.summary && <p className="text-sm text-fg-2">{localize(lesson.summary, lang, '')}</p>}
      {showLessonInfo && lesson.keyIdeas && (lesson.keyIdeas[lang === 'es' ? 'es' : 'en']?.length ?? 0) > 0 && (
        <div className="rounded-lg border border-line bg-bg/40 p-3">
          <div className="text-xs font-bold uppercase tracking-wide text-fg-3">Key ideas</div>
          <ul className="mt-1 list-disc pl-4 text-sm text-fg-2">{(lesson.keyIdeas[lang === 'es' ? 'es' : 'en'] ?? []).slice(0,5).map((x,i)=><li key={i}>{x}</li>)}</ul>
        </div>
      )}
      {showLessonInfo && lesson.commonMistakes && (lesson.commonMistakes[lang === 'es' ? 'es' : 'en']?.length ?? 0) > 0 && (
        <div className="rounded-lg border border-line bg-bg/40 p-3">
          <div className="text-xs font-bold uppercase tracking-wide text-fg-3">Common mistakes</div>
          <ul className="mt-1 list-disc pl-4 text-sm text-fg-2">{(lesson.commonMistakes[lang === 'es' ? 'es' : 'en'] ?? []).slice(0,4).map((x,i)=><li key={i}>{x}</li>)}</ul>
        </div>
      )}
    </div>
  )

  const actions = finished ? (
    <Link to="/endgames" className="btn btn-primary">{t('endgames.backToAll')}</Link>
  ) : (
    <div className="flex flex-wrap gap-2">
      <button className={`btn ${mode === 'learn' ? 'btn-primary' : ''}`} onClick={() => setMode('learn')}>{t('lessons.lesson', 'Learn')}</button>
      <button className={`btn ${mode === 'practice' ? 'btn-primary' : ''}`} onClick={() => setMode('practice')}>{t('lessons.practice', 'Practice')}</button>
      {state === 'stepDone' ? (
        <button className="btn btn-primary" onClick={next}>{stepIdx < steps.length - 1 ? t('common.next') : t('endgames.done')}</button>
      ) : (
        <button className="btn" onClick={hint} disabled={state !== 'playing'}>{t('common.hint', 'Hint')}</button>
      )}
      {line && <button className="btn" onClick={pz.showSolution} disabled={state !== 'playing'}>{t('puzzles.showSolution', 'Solution')}</button>}
      <button className="btn" onClick={() => setAttempt((a) => a + 1)}>{t('common.retry', 'Retry')}</button>
    </div>
  )

  return (
    <LessonLayout
      title={heading}
      back="/endgames"
      board={
        <Board
          key={`${stepIdx}-${attempt}`}
          fen={board.fen}
          orientation={solver}
          lastMove={board.lastMove}
          highlights={stepHighlights}
          shapes={stepShapes}
          movable={state === 'playing' && !finished ? solver : 'none'}
          onMove={boardMove}
          spotlight={spotlightSquares}
          onSpotlightDismiss={() => setSpotlightOff(true)}
        />
      }
      meta={
        <div className="flex items-center justify-between gap-2 text-xs text-fg-3">
          <span>{t('lessons.progress', 'Progress')}: {stepIdx + (state === 'stepDone' || finished ? 1 : 0)} / {steps.length}</span>
          <span>{t('endgames.title')}</span>
        </div>
      }
      comment={comment}
      actions={actions}
    />
  )
}
