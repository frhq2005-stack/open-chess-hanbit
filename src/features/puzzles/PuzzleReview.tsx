import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Target } from '@phosphor-icons/react'
import { BoardLayout } from '../../board/BoardLayout'
import { EmptyState, Panel, Skeleton } from '../../ui/kit'
import { dueReviewPuzzles, recordAttempt, type Puzzle } from './puzzlesData'
import { usePuzzle } from './usePuzzle'
import { StatusBlock } from './TrainerStatus'
import { AnalyzeButton, PuzzleActions, PuzzleBoard } from './PuzzleBoard'

export default function PuzzleReview() {
  const { t } = useTranslation()
  const [list, setList] = useState<Puzzle[] | null>(null)
  const [i, setI] = useState(0)
  const [key, setKey] = useState(0)
  const recorded = useRef(new Set<string>())

  useEffect(() => { void dueReviewPuzzles().then(setList) }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps -- key is retry counter
  const puzzle = useMemo(() => (list?.[i] ? { ...list[i] } : null), [list, i, key])
  const pz = usePuzzle(puzzle, {
    onDone: (solved) => {
      if (!puzzle || recorded.current.has(puzzle.id)) return
      recorded.current.add(puzzle.id)
      void recordAttempt(puzzle, solved, 'mistakes', false)
    },
  })
  const last = !!list && i + 1 >= list.length

  if (list && !list.length)
    return (
      <div className="mx-auto max-w-md p-6">
        <Panel>
          <h1 className="px-5 pt-5 text-lg font-extrabold">{t('puzzles.review', 'Review due')}</h1>
          <EmptyState icon={<Target size={28} weight="bold" aria-hidden="true" />} text={t('puzzles.reviewEmpty', 'No puzzles are due for review right now.')}>
            <Link to="/puzzles" className="btn btn-primary">{t('puzzles.back', 'Back to puzzles')}</Link>
          </EmptyState>
        </Panel>
      </div>
    )

  const meta = (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-fg-2">{t('puzzles.review', 'Review due')}</p>
      <p className="text-sm font-semibold tabular-nums text-fg-2">{list ? `${Math.min(i + 1, list.length)} / ${list.length}` : ''}</p>
    </div>
  )

  return (
    <BoardLayout
      board={<PuzzleBoard pz={pz} />}
      side={
        <Panel className="flex flex-col gap-4 p-5">
          {meta}
          {puzzle ? (
            <>
              <StatusBlock status={pz.status} color={pz.solverColor} />
              <PuzzleActions
                pz={pz}
                onNext={last ? undefined : () => { setI((n) => n + 1); setKey((k) => k + 1) }}
                nextLabel={last ? t('puzzles.more', 'Done') : undefined}
                onRetry={() => { recorded.current.delete(puzzle.id); setKey((k) => k + 1) }}
              >
                <AnalyzeButton puzzle={puzzle} />
                {last && <Link to="/puzzles" className="btn btn-primary">{t('puzzles.back', 'Back to puzzles')}</Link>}
              </PuzzleActions>
            </>
          ) : <Skeleton className="h-20 w-full" />}
        </Panel>
      }
    />
  )
}
