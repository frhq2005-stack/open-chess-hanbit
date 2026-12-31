import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BoardLayout } from '../../board/BoardLayout'
import { Panel, Skeleton } from '../../ui/kit'
import { getPuzzleRating, loadOpeningPuzzlePack, nextOpeningPuzzle, openingPuzzleTarget, recordAttempt, triedIn, type OpeningPuzzle, type OpeningPuzzleFilter } from './puzzlesData'
import { loadCourseIndex } from '../curriculum/courseV2'
import { usePuzzle } from './usePuzzle'
import { StatusBlock } from './TrainerStatus'
import { NoPuzzles } from './NoPuzzles'
import { AnalyzeButton, PuzzleActions, PuzzleBoard } from './PuzzleBoard'

const DIFFS: Array<{ key: NonNullable<OpeningPuzzleFilter['difficulty']>; label: string }> = [
  { key: 'very-easy', label: 'Very easy' },
  { key: 'easy', label: 'Easy' },
  { key: 'balanced', label: 'Balanced' },
  { key: 'hard', label: 'Hard' },
  { key: 'very-hard', label: 'Very hard' },
]

export default function PuzzleOpening() {
  const { t } = useTranslation()
  const { slug = 'catalan-opening' } = useParams()
  const [params, setParams] = useSearchParams()
  const theme = params.get('theme') ?? undefined
  const phase = (params.get('phase') as OpeningPuzzleFilter['phase']) || undefined
  const difficulty = (params.get('difficulty') as OpeningPuzzleFilter['difficulty']) || 'balanced'
  const [puzzle, setPuzzle] = useState<OpeningPuzzle | null>(null)
  const [empty, setEmpty] = useState<false | 'missing' | 'offline' | 'exhausted' | 'none'>(false)
  const [rating, setRating] = useState<number | null>(null)
  const [delta, setDelta] = useState<number | null>(null)
  const [key, setKey] = useState(0)
  const [seenOk, setSeenOk] = useState(false)
  const [_debug, setDebug] = useState('')
  const [side, setSide] = useState<'w' | 'b' | null>(null)
  const recorded = useRef<string | null>(null)
  const shownId = useRef<string | null>(null)
  const attempt = useRef(0)
  const loadSeq = useRef(0)

  useEffect(() => {
    let alive = true
    loadCourseIndex(slug).then((idx) => { if (alive) setSide(idx.color) }).catch(() => {})
    return () => { alive = false }
  }, [slug])

  const load = useCallback(async (allowSeen = seenOk) => {
    try {
    const seq = ++loadSeq.current
    attempt.current++
    setDelta(null)
    setEmpty(false)
    const r = await getPuzzleRating()
    setRating(r.rating)
    const target = openingPuzzleTarget(r.rating, difficulty)
    const filter: OpeningPuzzleFilter = { theme, phase, difficulty }
    const exclude = shownId.current ? new Set([shownId.current]) : undefined
    const sideOpt = side ?? undefined
    let p = (await nextOpeningPuzzle(slug, target, { filter, includeSeen: allowSeen, exclude, side: sideOpt }))
      ?? (exclude ? await nextOpeningPuzzle(slug, target, { filter, includeSeen: allowSeen, side: sideOpt }) : null)
    // Fallback: load raw pack directly (handles cache/filter edge cases)
    let dbg = ''
    if (!p) {
      try {
        const base = (import.meta as any).env?.BASE_URL || '/'
        const localUrl = (base === './' ? window.location.origin + '/' : base) + `data/puzzles/openings/${encodeURIComponent(slug)}.json`
        let pack = await loadOpeningPuzzlePack(slug)
        if (!pack) {
          // direct fallback fetch
          for (const u of [localUrl, `/data/puzzles/openings/${encodeURIComponent(slug)}.json`, `./data/puzzles/openings/${encodeURIComponent(slug)}.json`]) {
            try {
              const r = await fetch(u)
              if (r.ok) { pack = await r.json(); dbg = `pack:${pack?.puzzles?.length ?? 0} via ${u}`; break }
              dbg = `pack:null status=${r.status} url=${u}`
            } catch (e: any) {
              dbg = `fetch-err:${String(e?.message||e)} url=${u}`
            }
          }
        } else {
          dbg = `pack:${pack.puzzles?.length ?? 0}`
        }
        if (pack?.puzzles?.length) {
          let list = pack.puzzles.filter((x) => !exclude?.has(x.id))
          if (sideOpt) {
            list = list.filter((x: any) => (x.solver ?? (x.fen?.split(' ')[1] === 'w' ? 'b' : 'w')) === sideOpt)
          }
          p = list[Math.floor(Math.random() * Math.max(1, list.length))] ?? null
        }
      } catch (e: any) {
        dbg = `err:${String(e?.message || e)}`
      }
    }
    if (seq !== loadSeq.current) return
    recorded.current = null
    shownId.current = p?.id ?? null
    setDebug(dbg)
    if (!p) {
      setPuzzle(null)
      const missing = dbg.includes('pack:null') || dbg.includes('status=404')
      setEmpty((!navigator.onLine && !missing) ? 'offline' : (missing ? 'none' : 'exhausted'))
      return
    }
    setPuzzle(p)
    setKey((k) => k + 1)
    } catch (e:any) {
      setDebug(`err:${String(e?.message||e)}`)
      setPuzzle(null)
      setEmpty('none')
    }
  }, [slug, theme, phase, difficulty, seenOk, side])

  useEffect(() => { void load(seenOk) }, [load, seenOk])

  const retry = () => { attempt.current++; setDelta(null); setPuzzle((p) => (p ? { ...p } : p)); setKey((k) => k + 1) }

  const pz = usePuzzle(puzzle, {
    onDone: (solved) => {
      void (async () => {
        try {
          if (!puzzle || recorded.current === puzzle.id) return
          recorded.current = puzzle.id
          const mine = attempt.current
          if (await triedIn(puzzle.id, 'opening')) return
          const before = rating ?? 0
          const after = await recordAttempt(puzzle, solved, 'opening', true, theme ?? slug)
          if (after !== undefined) {
            setRating(after)
            if (mine === attempt.current) setDelta(after - before)
          }
        } catch {}
      })()
    },
  })

  const done = pz.status === 'solved' || pz.status === 'failed'
  const title = `${slug.replace(/-/g, ' ')} puzzles`
  const setDiff = (d: string) => { const n = new URLSearchParams(params); n.set('difficulty', d); setParams(n, { replace: true }) }

  if (empty)
    return (
      <div className="mx-auto max-w-md p-6">
        <Panel>
          <h1 className="px-5 pt-5 text-lg font-extrabold">{title}</h1>
          {empty === 'none' ? (
            <div className="px-5 pb-5 text-sm text-fg-2">
              <p>No puzzle pack is available for this opening yet.</p>
              <Link to="/openings?tab=courses" className="btn mt-3 inline-flex">{t('courses.title', 'Courses')}</Link>
            </div>
          ) : (
            <>
              <NoPuzzles
                reason={empty}
                theme={theme}
                onRetry={() => { setEmpty(false); void load(seenOk) }}
                onIncludePlayed={() => { setEmpty(false); setSeenOk(true); void load(true) }}
              />
            </>
          )}
        </Panel>
      </div>
    )

  return (
    <BoardLayout
      board={puzzle ? <PuzzleBoard key={key} pz={pz} /> : <Skeleton className="aspect-square w-full" />}
      side={
        <Panel className="flex flex-col overflow-hidden">
          <div className="border-b border-line p-4">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold capitalize">{title}</h1>
              {rating !== null && (
                <span className="tabular ml-auto rounded-md bg-panel-2 px-2.5 py-1 font-bold">
                  {rating}
                  {delta !== null && (
                    <span className={`ml-1.5 ${delta >= 0 ? 'text-win-text' : 'text-loss-text'}`}>
                      {delta >= 0 ? '+' : '−'}{Math.abs(delta)}
                    </span>
                  )}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DIFFS.map((d) => (
                <button key={d.key} type="button" aria-pressed={difficulty === d.key} className={`btn btn-sm !min-h-11 ${difficulty === d.key ? 'btn-primary' : ''}`} onClick={() => setDiff(d.key)}>{d.label}</button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {(['all', 'opening', 'middlegame', 'endgame'] as const).map((p) => {
                const active = (p === 'all' && !phase) || phase === p
                return (
                  <button key={p} type="button" aria-pressed={active} className={`btn btn-sm !min-h-11 ${active ? 'btn-primary' : ''}`} onClick={() => {
                    const n = new URLSearchParams(params)
                    if (p === 'all') n.delete('phase'); else n.set('phase', p)
                    setParams(n, { replace: true })
                  }}>{p === 'all' ? t('common.all', 'All') : p === 'opening' ? t('puzzles.phaseOpening', 'Opening') : p === 'middlegame' ? t('puzzles.phaseMiddlegame', 'Middlegame') : t('puzzles.phaseEndgame', 'Endgame')}</button>
                )
              })}
            </div>
          </div>

          <StatusBlock status={pz.status} color={pz.solverColor} />

          {puzzle && done && (
            <div className="px-4 pb-3 text-sm text-fg-3">
              <div className="tabular">{t('puzzles.puzzleRating', { rating: puzzle.rating })}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {puzzle.themes.slice(0, 4).map((th) => <span key={th} className="rounded bg-raise px-1.5 py-0.5 text-[11px]">{t(`themes.${th}`, th)}</span>)}
                {puzzle.phase && <span className="rounded bg-raise px-1.5 py-0.5 text-[11px]">{puzzle.phase}</span>}
              </div>
            </div>
          )}

          <PuzzleActions pz={pz} onRetry={retry} onNext={() => void load()} nextLabel={t('puzzles.next', 'Next')}>
            <AnalyzeButton puzzle={puzzle} />
          </PuzzleActions>
        </Panel>
      }
    />
  )
}
