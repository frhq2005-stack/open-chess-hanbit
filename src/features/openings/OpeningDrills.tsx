import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BoardShell, useSheet } from '../../ui/BoardShell'
import { usePuzzle } from '../puzzles/usePuzzle'
import { PuzzleBoard, HintButton, NextButton, RetryButton, SolutionButton } from '../puzzles/PuzzleBoard'
import { TrainerStatus } from '../puzzles/TrainerStatus'
import type { Puzzle } from '../puzzles/puzzlesData'

type DrillKind = 'middlegame' | 'endgame'
type PackPuzzles = { id: string; name: string; middlegame: Puzzle[]; endgame: Puzzle[] }

export default function OpeningDrills() {
  const { packId = '', kind = 'middlegame' } = useParams()
  const { t } = useTranslation()
  const [data, setData] = useState<PackPuzzles | null>(null)
  const [idx, setIdx] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const k: DrillKind = kind === 'endgame' ? 'endgame' : 'middlegame'
  const sheetApi = useSheet()

  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}data/opening-puzzles/${encodeURIComponent(packId)}.json`)
      .then(r => r.ok ? r.json() : null)
      .then((j) => { if (alive) setData(j) })
      .catch(() => { if (alive) setData(null) })
    return () => { alive = false }
  }, [packId])

  const list = useMemo(() => (data ? (k === 'endgame' ? data.endgame : data.middlegame) : []), [data, k])
  const puzzle = list[idx]
  const pz = usePuzzle(puzzle ?? null)

  if (!data) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>
  if (!puzzle) {
    return (
      <div className="p-4 grid gap-3">
        <p className="text-sm text-fg-2">{t('puzzles.noMore', 'No drills available for this opening yet.')}</p>
        <Link className="btn" to="/openings">{t('nav.openings')}</Link>
      </div>
    )
  }

  const status = pz.status === 'wrong' ? <TrainerStatus size="sm" tone="wrong" title={t('puzzles.incorrect')} /> :
    pz.status === 'solved' ? <TrainerStatus size="sm" tone="right" title={t('puzzles.correct')} /> :
    pz.status === 'failed' ? <TrainerStatus size="sm" tone="wrong" title={t('puzzles.failed', 'Missed')} /> : null

  return (
    <BoardShell
      title={k === 'endgame' ? t('openings.endgameDrills', 'Endgame drills') : t('openings.middlegameDrills', 'Middlegame drills')}
      sub={t('openings.drillsIntro', 'Solve tactics tied to your opening repertoire.')}
      back="/openings"
      strip={<div className="px-2 py-2"><p className="text-sm font-bold truncate">{data.name}</p><p className="text-xs text-fg-3">{k === 'endgame' ? t('openings.endgameDrillsHint', 'Practice endgames that fit this opening.') : t('openings.middlegameDrillsHint', 'Practice middlegame plans that fit this opening.')}</p></div>}
      board={<PuzzleBoard key={`${packId}-${k}-${idx}-${attempt}`} pz={pz} />}
      context={<div className="flex items-center gap-2 px-2 py-1 text-xs text-fg-3"><span className="flex-1 truncate">{status}</span><span className="tabular shrink-0">{idx + 1}/{list.length}</span></div>}
      actions={
        <div className="grid grid-cols-4 gap-2">
          <HintButton onClick={pz.hint} disabled={pz.status !== 'playing'} />
          <SolutionButton pz={pz} />
          <RetryButton onClick={() => setAttempt(a => a + 1)} />
          <NextButton onClick={() => { setIdx(i => (i + 1) % list.length); setAttempt(a => a + 1) }}>{t('common.next')}</NextButton>
        </div>
      }
      sheet={sheetApi.sheet}
      onSheetClose={sheetApi.close}
    />
  )
}
