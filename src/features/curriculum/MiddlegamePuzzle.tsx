import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'

type Puzzle = { id: string; fen: string; moves: string; rating: number; themes: string[]; opening: string }

async function loadAll(): Promise<Puzzle[]> {
  const [a, b] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/middlegame-puzzles.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    fetch(`${import.meta.env.BASE_URL}data/endgame-puzzles.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  ])
  const flat = (m: Record<string, Puzzle[]>) => Object.values(m).flat()
  return [...flat(a as Record<string, Puzzle[]>), ...flat(b as Record<string, Puzzle[]>)]
}

export default function MiddlegamePuzzle() {
  const { puzzleId } = useParams<{ puzzleId: string }>()
  const { t } = useTranslation()
  const [puzzles, setPuzzles] = useState<Puzzle[] | null>(null)
  const [ply, setPly] = useState(0)

  useEffect(() => { loadAll().then(setPuzzles) }, [])
  const puzzle = puzzles?.find((p) => p.id === puzzleId) ?? null

  const line = useMemo(() => (puzzle?.moves.split(' ').filter(Boolean) ?? []), [puzzle])
  // first move is the opponent's setup move in puzzle format; apply it, then solution starts
  const startFen = useMemo(() => {
    if (!puzzle) return null
    const game = new Chess(puzzle.fen)
    const first = line[0]
    if (first) {
      try { game.move({ from: first.slice(0, 2), to: first.slice(2, 4), promotion: first[4] }) } catch { /* ignore */ }
    }
    return game.fen()
  }, [puzzle, line])

  const solution = line.slice(1)
  const view = useMemo(() => {
    const fen = startFen ?? puzzle?.fen
    if (!fen) return { fen: 'start', lastMove: null as [string, string] | null }
    const game = new Chess(fen)
    const shown = solution.slice(0, ply)
    for (const m of shown) {
      try { game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }) } catch { break }
    }
    const hist = game.history({ verbose: true })
    const last = hist[hist.length - 1]
    return { fen: game.fen(), lastMove: last ? [last.from, last.to] as [string, string] : null }
  }, [startFen, puzzle, solution, ply])

  if (!puzzles) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>
  if (!puzzle) return <div className="p-4 text-sm text-fg-2">{t('puzzles.notFound', 'Puzzle not found')}</div>

  const atEnd = ply >= solution.length

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader title={`${puzzle.opening} · ${puzzle.rating}`} back="/curriculum" />
      <BoardLayout
        board={<Board fen={view.fen} orientation={view.fen.split(' ')[1] === 'w' ? 'w' : 'b'} lastMove={view.lastMove} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="text-sm font-bold">{puzzle.opening}</div>
              <div className="mt-1 text-xs text-fg-3">{puzzle.rating} · {puzzle.themes.slice(0, 3).join(', ')}</div>
            </Panel>
            <Panel className="p-4">
              <div className="flex flex-wrap gap-2">
                <button className="btn" onClick={() => setPly(0)}>{t('review.start')}</button>
                <button className="btn btn-primary" onClick={() => setPly((p) => Math.min(solution.length, p + 1))} disabled={atEnd}>{t('review.next')}</button>
              </div>
              {atEnd && <p className="mt-3 text-sm text-accent-mark font-semibold">{t('puzzles.solved', 'Solved')}</p>}
            </Panel>
          </div>
        }
      />
    </div>
  )
}
