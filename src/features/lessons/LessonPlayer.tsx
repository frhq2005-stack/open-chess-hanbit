import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { ArrowCounterClockwise, ArrowRight, BookOpen, CheckCircle, Eye, Lightbulb } from '@phosphor-icons/react'
import { Board } from '../../board/Board'
import { toast } from '../../ui/kit'
import { NotFound } from '../../ui/NotFound'
import { LESSONS, type LessonStep } from './lessonData'
import { useSettings } from '../../settings'
import { fenTurn, parseUci, playUci } from '../../chess/util'
import { play, playMoveSound } from '../../chess/sounds'
import { sharedEngine } from '../../engine/engine'
import { db, put, type LessonProgressRow } from '../../db/db'
import { recordSrsResult } from '../../srs/scheduler'
import { localize } from '../../i18n/content'
import { usePuzzle, type PuzzleStatus } from '../puzzles/usePuzzle'
import { BoardShell, useSheet } from '../../ui/BoardShell'

type State = 'playing' | 'wrong' | 'stepDone' | 'failed' | 'thinking'
/** Pause on a finished step so the learner sees why it worked before the next one starts. */
/** An engine score below this (centipawns, for the attacker) means a held draw is really held. */
const HOLD_MARGIN = 150

/** A puzzle step's progress in the lesson's terms: the reply on its way still counts as playing. */
function puzzleState(status: PuzzleStatus): State {
  if (status === 'wrong') return 'wrong'
  if (status === 'solved' || status === 'failed') return 'stepDone'
  return 'playing'
}

export default function LessonPlayer() {
  const { id } = useParams()
  const { t } = useTranslation()
  const nav = useNavigate()
  const lang = useSettings((s) => s.lang)
  const idx = LESSONS.findIndex((l) => l.id === id)
  const lesson = LESSONS[idx]
  const [stepIdx, setStepIdx] = useState(0)
  const [finished, setFinished] = useState(false)
  const step: LessonStep | undefined = lesson?.steps[stepIdx]
  const [attempt, setAttempt] = useState(0)
  /** bumped with each try, so an engine reply still on its way is dropped */
  const round = useRef(0)
  useEffect(() => () => {
    round.current++
  }, [stepIdx, attempt])
  // practice steps play against the engine here; puzzle steps run through usePuzzle below
  const chess = useRef(new Chess())
  const [fen, setFen] = useState(step?.fen ?? '')
  const [lastMove, setLastMove] = useState<[string, string] | null>(null)
  const [practiceState, setState] = useState<State>('playing')
  const [highlights, setHighlights] = useState<Map<string, string> | undefined>()
  const sheetApi = useSheet()

  const solver = step ? fenTurn(step.fen) : 'w'

  useEffect(() => {
    if (!step) return
    chess.current = new Chess(step.fen)
    setFen(step.fen)
    setLastMove(null)
    setHighlights(undefined)
    setState('playing')
    if (step.kind === 'practice') void sharedEngine().newGame()
  }, [step, attempt])

  const saveProgress = useCallback(
    async (stepsDone: number, completed: boolean) => {
      if (!lesson) return
      const existing = await db.lessonProgress.where('lessonId').equals(lesson.id).first()
      await put<LessonProgressRow>('lessonProgress', {
        id: existing?.id ?? lesson.id,
        lessonId: lesson.id,
        stepsDone: Math.max(stepsDone, existing?.stepsDone ?? 0),
        completed: completed || !!existing?.completed,
      })
    },
    [lesson],
  )

  const saveStep = () => {
    void saveProgress(stepIdx + 1, stepIdx === lesson!.steps.length - 1)
    void recordSrsResult('lesson', `${lesson!.id}:${stepIdx}`, true).catch(() => {})
  }

  const stepComplete = () => {
    play('correct')
    setState('stepDone')
    saveStep()
  }

  // a fresh line per try: Retry restarts it
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `attempt` is the retry counter
  const line = useMemo(() => (step?.kind === 'puzzle' ? { ...step } : null), [step, attempt])
  // usePuzzle plays the success sound itself, and only for a step solved without a miss, a hint or the solution.
  // Progress is how far the lesson was read, not a score: a step seen through its solution counts too,
  // as one finished after hints and any number of tries always did.
  const pz = usePuzzle(line, { setupMove: false, onDone: saveStep })
  const state: State = line ? puzzleState(pz.status) : practiceState
  const board = line ? pz : { fen, lastMove, highlights }

  const engineReply = async () => {
    if (!step || step.kind !== 'practice') return
    setState('thinking')
    const mine = round.current
    try {
      await engineMove(step, mine)
    } catch {
      // a crashed engine must not leave the board waiting: fail the try so Retry restarts the step
      if (mine !== round.current) return
      toast(t('common.error'), 'error')
      setState('failed')
    }
  }

  const engineMove = async (step: Extract<LessonStep, { kind: 'practice' }>, mine: number) => {
    const r = await sharedEngine().search(chess.current.fen(), { movetime: 350, elo: step.elo })
    if (!r.bestmove || mine !== round.current) return
    const m = playUci(chess.current, r.bestmove)
    if (m) {
      playMoveSound(m)
      setLastMove([m.from, m.to])
      setFen(chess.current.fen())
    }
    if (chess.current.isGameOver()) {
      // a draw the engine's move forces still meets a draw goal; being mated never does
      if (step.goal === 'draw' && !chess.current.isCheckmate()) return stepComplete()
      play('wrong')
      setState('failed')
      return
    }
    // a promote goal with no pawn left (captured, or promoted somewhere it does not count) cannot be met
    if (step.goal === 'promote' && !chess.current.board().some((row) => row.some((sq) => sq?.type === 'p' && sq.color === solver))) {
      play('wrong')
      setState('failed')
      return
    }
    // a drawn ending rarely ends by itself: after holding long enough, ask the engine whether it still sees a win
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
    // practice against the engine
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
      void recordSrsResult('lesson', `${lesson!.id}:${stepIdx}`, false).catch(() => {})
      return setState('failed')
    }
    // a promotion the defender cannot capture at once is the point of a promote goal
    if (step.goal === 'promote' && m.promotion === 'q' && !chess.current.moves({ verbose: true }).some((x) => x.to === m.to)) return stepComplete()
    void engineReply()
  }
  // Board keeps the handler from its last render; a puzzle step starts with identical board props
  // before and after usePuzzle's reset, so the call goes through a ref to reach the current one
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove
  const boardMove = useCallback((from: string, to: string, promotion?: string) => onMoveRef.current(from, to, promotion), [])

  const hint = () => {
    if (!step || state !== 'playing') return
    if (step.kind === 'puzzle') {
      pz.hint()
    } else {
      // a hint that arrives after the position moved on (the user played, the engine replied) is stale
      const asked = chess.current.fen()
      const mine = round.current
      void sharedEngine()
        .search(asked, { depth: 14 })
        .then((r) => {
          if (r.bestmove && mine === round.current && chess.current.fen() === asked) setHighlights(new Map([[parseUci(r.bestmove).from, 'hint-from']]))
        })
        .catch(() => undefined)
    }
  }

  const next = useCallback(() => {
    if (lesson && stepIdx < lesson.steps.length - 1) setStepIdx((s) => s + 1)
    else setFinished(true)
  }, [lesson, stepIdx])

  // Progress was already saved when the step finished; only advance the view here.
  useEffect(() => {
    if (finished || state !== 'stepDone') return
    next()
  }, [finished, state, stepIdx, next])

  if (!lesson || !step) {
    return (
      <NotFound
        title={t('lessons.notFound')}
        action={
          <Link to="/lessons" className="btn btn-primary">
            {t('lessons.title', 'Lessons')}
          </Link>
        }
      />
    )
  }

  const retry = () => {
    setAttempt((a) => a + 1)
  }
  const nextLesson = LESSONS[idx + 1]
  /** a puzzle step finished after a miss, a hint or the solution is done, not "well done" */
  const cleanStep = pz.status === 'solved'

  const stepText = localize(step.text, lang, `lessons.${lesson.id}.steps.${stepIdx}`)
  const introText = localize(lesson.intro, lang, `lessons.${lesson.id}.intro`)

  const openNotes = () => {
    sheetApi.open(
      t('lessons.lesson', 'Lesson'),
      <div className="space-y-3 text-sm">
        <p className="text-base font-semibold text-fg">{stepText}</p>
        {stepIdx === 0 && <p className="text-fg-2">{introText}</p>}
        {step.kind === 'practice' && (
          <p className="text-xs text-fg-3">{t('lessons.practice')} · {t('lessons.practiceGoal', { goal: t(`lessons.goal.${step.goal}`) })}</p>
        )}
      </div>,
    )
  }

  const strip = finished ? (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-panel px-3 py-2.5">
      <CheckCircle size={26} weight="fill" className="shrink-0 text-accent-mark" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-bold text-fg">{t('lessons.finished')}</p>
        <p className="truncate text-xs text-fg-2">{localize(lesson.title, lang, `lessons.${lesson.id}.title`)}</p>
      </div>
    </div>
  ) : (
    <button type="button" className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-panel px-3 py-2 text-left hover:bg-raise" onClick={openNotes}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-base text-[var(--on-accent)]" aria-hidden="true">♞</div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-fg">{stepText}</p>
        {step.kind === 'practice' && <p className="mt-0.5 text-xs text-fg-3">{t('lessons.practice')} · {t(`lessons.goal.${step.goal}`)}</p>}
      </div>
      <BookOpen size={18} weight="bold" className="shrink-0 text-fg-3" aria-hidden="true" />
    </button>
  )

  const statusLine = state === 'wrong' ? t('puzzles.incorrect') : state === 'failed' ? t('lessons.failure') : state === 'stepDone' ? (step.kind === 'practice' ? t('lessons.success') : cleanStep ? t('lessons.wellDone') : t('lessons.stepDone')) : state === 'thinking' ? t('common.loading', '…') : null
  const context = (
    <div className="flex items-center gap-3 py-1">
      <div className="flex min-w-0 flex-1 gap-1" aria-hidden>
        {lesson.steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < stepIdx || (i === stepIdx && (state === 'stepDone' || finished)) ? 'bg-accent' : 'bg-raise-2'}`} />
        ))}
      </div>
      {statusLine ? (
        <span className={`shrink-0 truncate text-xs font-bold ${state === 'stepDone' ? 'text-good' : state === 'thinking' ? 'text-fg-3' : 'text-bad'}`} style={{ maxWidth: '48%' }}>{statusLine}</span>
      ) : (
        <span className="tabular shrink-0 text-xs font-semibold text-fg-3">{t('lessons.step', { n: stepIdx + 1, total: lesson.steps.length })}</span>
      )}
    </div>
  )

  const headerRight = !finished ? (
    <button type="button" className="btn btn-ghost btn-icon mr-1 !min-h-10 !min-w-10 shrink-0" onClick={openNotes} aria-label={t('lessons.lesson', 'Lesson notes')} title={t('lessons.lesson', 'Lesson notes')}>
      <BookOpen size={20} weight="bold" />
    </button>
  ) : undefined

  const actions = finished ? (
    <div className="grid gap-2">
      {nextLesson && (
        <button type="button" className="btn btn-primary w-full" onClick={() => { setStepIdx(0); setFinished(false); nav(`/lessons/${nextLesson.id}`) }}>
          {t('lessons.nextLesson')} <ArrowRight size={20} weight="bold" aria-hidden="true" />
        </button>
      )}
      <button type="button" className="btn w-full justify-center" onClick={() => nav('/lessons')}>{t('lessons.title', 'All lessons')}</button>
    </div>
  ) : state === 'stepDone' ? (
    <div className="grid gap-1.5">
      <button type="button" className="btn btn-primary w-full" onClick={next}>
        {stepIdx < lesson.steps.length - 1 ? t('common.next') : t('lessons.finished', 'Finish')} <ArrowRight size={20} weight="bold" aria-hidden="true" />
      </button>
      {line && !cleanStep ? (
        <button type="button" className="btn btn-ghost btn-sm mx-auto" onClick={retry}>
          <ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" /> {t('common.retry')}
        </button>
      ) : null}
    </div>
  ) : (
    <div className="grid grid-cols-3 gap-2">
      <button type="button" className="btn btn-sm !min-h-11 !px-2 gap-1.5 text-xs" onClick={hint} disabled={state !== 'playing'}>
        <Lightbulb size={18} weight="bold" className="shrink-0" aria-hidden="true" /> {t('puzzles.hint')}
      </button>
      {line ? (
        <button type="button" className="btn btn-sm !min-h-11 !px-2 gap-1.5 text-xs" onClick={pz.showSolution} disabled={pz.status === 'loading' || (state !== 'playing' && state !== 'wrong')}>
          <Eye size={18} weight="bold" className="shrink-0" aria-hidden="true" /> {t('puzzles.solution')}
        </button>
      ) : (
        <button type="button" className="btn btn-sm !min-h-11 !px-2 gap-1.5 text-xs" onClick={openNotes}>
          <BookOpen size={18} weight="bold" className="shrink-0" aria-hidden="true" /> {t('lessons.lesson', 'Lesson')}
        </button>
      )}
      <button type="button" className={`btn btn-sm !min-h-11 !px-2 gap-1.5 text-xs ${state === 'failed' ? 'btn-primary' : ''}`} onClick={retry}>
        <ArrowCounterClockwise size={18} weight="bold" className="shrink-0" aria-hidden="true" /> {t('puzzles.retry')}
      </button>
    </div>
  )

  return (
    <BoardShell
      title={localize(lesson.title, lang, `lessons.${lesson.id}.title`)}
      back="/lessons"
      headerRight={headerRight}
      strip={strip}
      board={
        <Board
          key={`${stepIdx}-${attempt}`}
          fen={board.fen}
          orientation={solver}
          lastMove={board.lastMove}
          highlights={board.highlights}
          movable={state === 'playing' && !finished ? solver : 'none'}
          onMove={boardMove}
        />
      }
      context={context}
      actions={actions}
      sheet={sheetApi.sheet}
      onSheetClose={sheetApi.close}
    />
  )
}
