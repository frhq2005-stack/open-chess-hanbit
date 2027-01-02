import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { DrawShape } from '@lichess-org/chessground/draw'
import { ArrowRight, Brain } from '@phosphor-icons/react'
import { Board } from '../../board/Board'
import { BoardShell } from '../../ui/BoardShell'
import { answerQuality, cardCount, dueCards, grade, nextInSession, previousMove } from './repertoire'
import type { RepertoireRow } from '../../db/db'
import { START_FEN } from '../../chess/util'
import { uciArrow } from '../../board/shapes'
import { usePuzzle, type PuzzleLine } from '../puzzles/usePuzzle'
import { TrainerStatus } from '../puzzles/TrainerStatus'

export default function OpeningTrainer() {
  const { color = 'w' } = useParams()
  const side = color === 'b' ? 'b' : 'w'
  // a trainer per side: nothing of the other side's session shows while this one loads
  return <Trainer key={side} side={side} />
}

function Trainer({ side }: { side: 'w' | 'b' }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [queue, setQueue] = useState<RepertoireRow[] | null>(null)
  /** cards on this side, due or not: none means the repertoire has no lines yet */
  const [total, setTotal] = useState<number | null>(null)
  const [card, setCard] = useState<RepertoireRow | null>(null)
  /** bumped per card shown, so a card asked again starts afresh */
  const [shown, setShown] = useState(0)
  /** cards missed this session, asked again once before "all done" */
  const missed = useRef<RepertoireRow[]>([])
  const grading = useRef<Promise<void>>(Promise.resolve())
  const reasking = useRef(false)
  // when the current card appeared, to grade by answer time
  const shownAt = useRef(0)

  const show = (c: RepertoireRow | null) => {
    shownAt.current = performance.now()
    setCard(c)
    if (c) setShown((n) => n + 1)
  }

  const load = useCallback(async () => {
    const q = await dueCards(side)
    setTotal(q.length ? q.length : await cardCount(side))
    missed.current = []
    reasking.current = false
    setQueue(q)
    show(q[0] ?? null)
  }, [side])

  useEffect(() => {
    void load()
  }, [load])

  // a card is a one-move line; a miss leaves it open until the shown move is played
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `shown` restarts a card asked again
  const line: PuzzleLine | null = useMemo(() => (card ? { fen: card.fen, moves: [card.uci], before: previousMove(card) } : null), [card, shown])
  const pz = usePuzzle(line, {
    setupMove: false,
    // only the repertoire move is right, even when another one mates
    mateCounts: false,
    onDone: (solved) => {
      // a miss was graded when it happened; playing the shown move afterwards only opens Next
      if (solved && card) void grade(card, answerQuality(true, performance.now() - shownAt.current))
    },
    onMiss: () => {
      if (!card) return
      grading.current = grade(card, answerQuality(false, 0)).then((graded) => {
        if (!reasking.current) missed.current.push(graded)
      })
    },
  })
  /** 'wrong': the right move is shown and has to be played; 'fixed': it was, Next is open. */
  const result = !card ? null : pz.status === 'solved' ? 'right' : pz.status === 'failed' ? 'fixed' : pz.failed ? 'wrong' : null
  /** a wrong move on show, before the position snaps back */
  const flashing = pz.status === 'wrong'

  const next = async () => {
    if (!queue) return
    // a miss is queued for its re-ask only once its grade is stored
    await grading.current
    const step = nextInSession(queue.slice(1), missed.current, reasking.current)
    if (!step) return void load()
    if (step.reasking !== reasking.current) missed.current = []
    reasking.current = step.reasking
    setQueue(step.queue)
    show(step.queue[0])
  }

  // the move to play after a miss, as an arrow
  const shapes: DrawShape[] | undefined = useMemo(() => {
    if (!card || result !== 'wrong' || flashing) return undefined
    return [uciArrow(card.uci, 'green')]
  }, [card, result, flashing])
  const canMove = card && pz.status === 'playing'
  // before the first card the board waits on the starting position

  const strip = (
    <div className="flex items-center gap-2 px-2 py-1">
      <Brain size={20} weight="fill" className="shrink-0 text-[var(--q-book)]" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold">{side === 'w' ? t('openings.repertoireWhite') : t('openings.repertoireBlack')}</div>
        <div className="truncate text-[11px] text-fg-3">{t('openings.trainerIntro', 'Recall the right move for each position.')}</div>
      </div>
      {queue && <span className="tabular shrink-0 text-xs text-fg-3">{t('openings.dueCount', { count: queue.length })}</span>}
    </div>
  )
  const context = (
    <div className="px-2 py-1 text-xs text-fg-3">{card ? card.line : t('openings.allDone')}</div>
  )
  const actions = (
    <div className="grid gap-2">
      {card && !result && <p className="text-sm font-bold">{t('openings.yourMove')}</p>}
      <div role="status">
        {card && result === 'right' && <TrainerStatus size="md" tone="right" title={t('openings.rightRep')} />}
        {card && (result === 'wrong' || result === 'fixed') && (
          <TrainerStatus size="md" tone="wrong" motion={result === 'wrong' ? 'shake' : null} title={t('openings.wrongRep', { san: card.san })} sub={result === 'wrong' && t('openings.playShown')} />
        )}
      </div>
      {(result === 'right' || result === 'fixed') && (
        <button className="btn btn-primary btn-lg w-full" onClick={() => void next()}>{t('common.next')} <ArrowRight size={20} weight="bold" aria-hidden="true" /></button>
      )}
      {queue && !card && total === 0 && (
        <Link to="/openings" className="btn btn-primary w-full">{t('openings.openExplorer')}</Link>
      )}
      {queue && !card && total !== 0 && (
        <button className="btn w-full" onClick={() => nav('/openings?tab=repertoire')}>{t('common.back')}</button>
      )}
    </div>
  )

  return (
    <BoardShell
      title={side === 'w' ? t('openings.repertoireWhite') : t('openings.repertoireBlack')}
      back="/openings"
      strip={strip}
      board={
        <Board
          fen={shown ? pz.fen : START_FEN}
          orientation={side}
          lastMove={shown ? pz.lastMove : null}
          highlights={pz.highlights}
          shapes={shapes}
          movable={canMove ? side : 'none'}
          onMove={pz.onMove}
        />
      }
      context={context}
      actions={actions}
    />
  )
}
