import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'
import { play, playMoveSound } from '../../chess/sounds'
import { uciArrow } from '../../board/shapes'

type Puzzle = { id: string; fen: string; moves: string; rating: number; themes: string[]; opening: string }

async function loadAll(): Promise<Puzzle[]> {
  const [a, b] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/middlegame-puzzles.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    fetch(`${import.meta.env.BASE_URL}data/endgame-puzzles.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  ])
  const flat = (m: Record<string, Puzzle[]>) => Object.values(m).flat()
  return [...flat(a as Record<string, Puzzle[]>), ...flat(b as Record<string, Puzzle[]>)]
}

function uciToMove(uci: string) { return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] } }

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

export default function MiddlegamePuzzle() {
  const { puzzleId } = useParams<{ puzzleId: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [puzzles, setPuzzles] = useState<Puzzle[] | null>(null)
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [done, setDone] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => { loadAll().then(setPuzzles) }, [])
  const puzzle = puzzles?.find((p) => p.id === puzzleId) ?? null
  const openingPuzzles = useMemo(() => puzzle ? (puzzles ?? []).filter((item) => item.opening === puzzle.opening) : [], [puzzle, puzzles])
  const currentOpeningIndex = openingPuzzles.findIndex((item) => item.id === puzzleId)
  const nextOpeningPuzzle = openingPuzzles[currentOpeningIndex + 1] ?? null
  const solution = useMemo(() => (puzzle?.moves.split(' ').filter(Boolean).slice(1) ?? []), [puzzle])

  const startFen = useMemo(() => {
    if (!puzzle) return null
    const game = new Chess(puzzle.fen)
    const first = puzzle.moves.split(' ').filter(Boolean)[0]
    if (first) { try { game.move(uciToMove(first)) } catch { /* ignore */ } }
    return game.fen()
  }, [puzzle])

  const clearTimer = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null } }
  useEffect(() => () => clearTimer(), [])
  useEffect(() => { setStep(0); setWrong(false); setDone(false); setShowHint(false); clearTimer() }, [puzzleId])

  // after user's correct move, auto-play opponent reply if there is one
  useEffect(() => {
    clearTimer()
    if (done || !startFen) return
    // opponent replies are at odd indices in solution (0-based: user, opp, user, opp...)
    if (step % 2 !== 1) return
    const uci = solution[step]
    if (!uci) { setDone(true); return }
    timer.current = window.setTimeout(() => {
      setStep((s) => s + 1)
    }, 450)
    return clearTimer
  }, [step, done, startFen, solution])

  const view = useMemo(() => {
    const fen = startFen ?? puzzle?.fen
    if (!fen) return { fen: 'start', lastMove: null as [string, string] | null, turn: 'w' as const }
    const game = new Chess(fen)
    const shown = solution.slice(0, step)
    let last: [string, string] | null = null
    for (const m of shown) {
      try { const mv = game.move(uciToMove(m)); if (mv) last = [mv.from, mv.to] } catch { break }
    }
    return { fen: game.fen(), lastMove: last, turn: game.turn() }
  }, [startFen, puzzle, solution, step])

  const onMove = useCallback((from: string, to: string, promotion?: string) => {
    if (!startFen || done) return
    if (step % 2 !== 0) return // not user's turn
    const expected = solution[step]
    if (!expected) return
    const uci = from + to + (promotion ?? '')
    if (uci === expected || uci.slice(0, 4) === expected.slice(0, 4)) {
      const g = new Chess(view.fen)
      try { const m = g.move({ from, to, promotion }); if (m) playMoveSound(m) } catch { return }
      setWrong(false)
      setShowHint(false)
      const next = step + 1
      if (next >= solution.length) { setStep(next); setDone(true); play('correct') }
      else setStep(next)
      return
    }
    play('wrong')
    setWrong(true)
  }, [startFen, done, step, solution, view.fen])

  if (!puzzles) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>
  if (!puzzle) return <div className="p-4 text-sm text-fg-2">{t('puzzles.notFound', 'Puzzle not found')}</div>

  const userTurn = !done && step % 2 === 0
  const hintUci = userTurn ? solution[step] : null
  const shapes = showHint && hintUci ? [uciArrow(hintUci, 'green')] : []

  const prompt = done
    ? t('puzzles.solved', 'Solved!')
    : wrong
      ? t('lessons.tryAgain', 'Try again.')
      : userTurn
        ? t('puzzles.findBestMove', 'Find the best move.')
        : t('openings.opponentMove', 'Opponent plays...')

  const controls = (
    <div className="grid gap-2">
      <MascotBubble text={prompt} label={t('curriculum.kind.middlegame', 'Puzzle')} />
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => { setStep(0); setWrong(false); setDone(false); setShowHint(false) }}>{t('common.reset', 'Restart')}</button>
        {!done && <button className="btn" onClick={() => setShowHint(true)}>{t('common.hint', 'Hint')}</button>}
        {done && nextOpeningPuzzle && (
          <button className="btn btn-primary" onClick={() => navigate(`/middlegame/${nextOpeningPuzzle.id}`)}>
            {t('common.next', 'Next')} · {nextOpeningPuzzle.opening}
          </button>
        )}
        {done && !nextOpeningPuzzle && puzzle.opening && (
          <Link className="btn btn-primary" to="/endgames">{t('endgames.title', 'Endgames')}</Link>
        )}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader title={`${puzzle.opening} · ${puzzle.rating}`} back="/curriculum" sub={t('curriculum.middlegameIntro', 'Practice a tactical pattern from this opening.')} />
      <BoardLayout
        above={<div className="grid gap-2">{controls}</div>}
        board={<Board fen={view.fen} orientation={view.turn === 'w' ? 'w' : 'b'} lastMove={view.lastMove} movable={userTurn ? (view.turn === 'w' ? 'white' : 'black') : 'none'} onMove={onMove} shapes={shapes} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="text-sm font-bold">{puzzle.opening}</div>
              <div className="mt-1 text-xs text-fg-3">{puzzle.rating} · {puzzle.themes.slice(0, 3).join(', ')}</div>
            </Panel>
            <div className="hidden lg:block">{controls}</div>
          </div>
        }
      />
    </div>
  )
}
