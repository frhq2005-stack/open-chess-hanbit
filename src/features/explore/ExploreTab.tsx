import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { queryPosition, groupHitsByOpening, loadExploreOpenings, loadSavedPositions, saveSavedPositions, type ExploreOpening, type SavedPosition } from './exploreIndex'
import { TrapsPanel } from '../traps/TrapsPanel'

type Section = 'explorer' | 'encyclopedia' | 'traps' | 'saved'

function startFen() { return new Chess().fen() }

export default function ExploreTab() {
  const [section, setSection] = useState<Section>('explorer')
  const [fen, setFen] = useState(startFen())
  const [history, setHistory] = useState<string[]>([startFen()])
  const [histIdx, setHistIdx] = useState(0)
  const [orientation, setOrientation] = useState<'white'|'black'>('white')
  const [query, setQuery] = useState('')
  const [elo, setElo] = useState<number | 'all'>('all')
  const [colorFilter, setColorFilter] = useState<'all'|'w'|'b'>('all')
  const [mode, setMode] = useState<'position'|'exact'>('position')
  const [hitsState, setHitsState] = useState<Awaited<ReturnType<typeof queryPosition>>>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [ency, setEncy] = useState<ExploreOpening[]>([])
  const [saved, setSaved] = useState<SavedPosition[]>(() => loadSavedPositions())
  const [fenInput, setFenInput] = useState('')
  const [pgnInput, setPgnInput] = useState('')
  const [status, setStatus] = useState('')

  // SAN history tracked alongside FEN history
  const [sanHistory, setSanHistory] = useState<string[]>([])

  useEffect(() => {
    let dead = false
    setLoading(true)
    setLoadError(null)
    void queryPosition(fen).then((r) => {
      if (dead) return
      setHitsState(r)
      setLoading(false)
      if (!r) setLoadError('Opening index could not be loaded. Connect to the internet once to download it, then it works offline.')
    }).catch((e) => {
      if (dead) return
      setHitsState(null); setLoading(false)
      setLoadError(String(e?.message || e || 'Failed to load index'))
    })
    return () => { dead = true }
  }, [fen])

  useEffect(() => { if (section === 'encyclopedia' && ency.length === 0) void loadExploreOpenings().then(f => setEncy(f.openings || [])).catch(() => {}) }, [section, ency.length])

  function pushFen(nextFen: string, san?: string) {
    const nextHist = history.slice(0, histIdx + 1)
    nextHist.push(nextFen)
    setHistory(nextHist)
    setHistIdx(nextHist.length - 1)
    setFen(nextFen)
    if (san !== undefined) setSanHistory((s) => [...s.slice(0, histIdx), san])
  }

  function onMove(from: string, to: string, promotion?: string) {
    const c = new Chess(fen)
    const m = c.move({ from, to, promotion: promotion || 'q' })
    if (!m) return
    pushFen(c.fen(), m.san)
  }

  function undo() {
    if (histIdx <= 0) return
    const next = histIdx - 1
    setHistIdx(next); setFen(history[next]); setSanHistory((s) => s.slice(0, next))
  }
  function redo() {
    if (histIdx >= history.length - 1) return
    const next = histIdx + 1
    setHistIdx(next); setFen(history[next])
  }
  function reset() { setHistory([startFen()]); setHistIdx(0); setFen(startFen()); setSanHistory([]); setStatus('') }

  function loadFen() {
    try { const c = new Chess(fenInput.trim()); const f = c.fen(); setHistory([f]); setHistIdx(0); setFen(f); setSanHistory([]); setStatus('FEN loaded') }
    catch { setStatus('Invalid FEN') }
  }
  function loadPgn() {
    try {
      const c = new Chess()
      c.loadPgn(pgnInput.trim())
      const verbose = c.history({ verbose: true })
      const replay = new Chess()
      const fens = [replay.fen()]
      const sans: string[] = []
      for (const m of verbose) { replay.move(m.san); fens.push(replay.fen()); sans.push(m.san) }
      setHistory(fens); setHistIdx(fens.length - 1); setFen(fens[fens.length - 1]); setSanHistory(sans); setStatus('PGN loaded')
    } catch { setStatus('Invalid PGN') }
  }

  function bookmark() {
    const name = prompt('Save position as:', `Position ${saved.length + 1}`) || ''
    if (!name.trim()) return
    const next = [{ id: `${Date.now()}`, name: name.trim(), fen, createdAt: Date.now() }, ...saved]
    setSaved(next); saveSavedPositions(next); setStatus('Saved')
  }

  const grouped = useMemo(() => {
    const raw = hitsState?.hits || []
    const filtered = raw.filter(h => (elo === 'all' || h.ratings.includes(elo)) && (colorFilter === 'all' || h.opening.color === colorFilter))
    // exact mode: keep lines whose SAN prefix matches actual played SAN history
    const byMode = mode === 'exact'
      ? filtered.filter(h => {
          const lineSans = h.line.san ? h.line.san.split(' ').filter(Boolean) : []
          if (sanHistory.length > lineSans.length) return false
          for (let i=0;i<sanHistory.length;i++) if (lineSans[i] !== sanHistory[i]) return false
          return true
        })
      : filtered
    return groupHitsByOpening(byMode)
  }, [hitsState, elo, colorFilter, mode, sanHistory])

  const continuations = useMemo(() => {
    const map = new Map<string, {uci:string;san:string;count:number;openings:Set<string>;ratings:Set<number>}>()
    for (const g of grouped) for (const l of g.lines) for (const c of l.continuations) {
      const ex = map.get(c.uci)
      if (ex) { ex.count += c.count; ex.openings.add(g.opening.name); c.ratings.forEach(r=>ex.ratings.add(r)) }
      else map.set(c.uci, { uci:c.uci, san:c.san, count:c.count, openings:new Set([g.opening.name]), ratings:new Set(c.ratings) })
    }
    return [...map.values()].sort((a,b)=>b.count-a.count)
  }, [grouped])

  function playContinuation(uci: string) {
    const c = new Chess(fen)
    const m = c.move({ from: uci.slice(0,2), to: uci.slice(2,4), promotion: uci.slice(4) || undefined })
    if (!m) return
    pushFen(c.fen(), m.san)
  }

  const filteredEncy = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ency.filter(o => (colorFilter === 'all' || o.color === colorFilter) && (!q || o.name.toLowerCase().includes(q) || o.slug.includes(q)))
  }, [ency, query, colorFilter])

  return (
    <div className="grid gap-3">
      <div className="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Explore sections">
        {([['explorer','Position Explorer'],['encyclopedia','Encyclopedia'],['traps','Traps'],['saved','Saved']] as const).map(([id,label]) => (
          <button key={id} className={`btn btn-sm !min-h-11 shrink-0 !rounded-full !px-3 ${section===id?'ring-1 ring-accent bg-raise text-fg':'text-fg-2'}`} onClick={() => setSection(id)}>{label}</button>
        ))}
      </div>

      {section === 'explorer' && (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div className="grid gap-2">
            <div className="overflow-hidden rounded-2xl border border-line bg-panel">
              <Board fen={fen} orientation={orientation} movable="both" onMove={onMove} shapes={continuations.slice(0,4).map((c,i)=>({orig:c.uci.slice(0,2), dest:c.uci.slice(2,4), brush: i===0?'green':'blue'})) as any} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button className="btn btn-sm !min-h-11" onClick={undo}>Undo</button>
              <button className="btn btn-sm !min-h-11" onClick={redo}>Redo</button>
              <button className="btn btn-sm !min-h-11" onClick={reset}>Reset</button>
              <button className="btn btn-sm !min-h-11" onClick={() => setOrientation(o=>o==='white'?'black':'white')}>Flip</button>
              <button className="btn btn-sm !min-h-11" onClick={bookmark}>Save</button>
            </div>
            <div className="card grid gap-2 p-3">
              <div className="text-xs font-semibold text-fg-3">FEN</div>
              <div className="flex gap-2"><input className="input min-w-0 flex-1" value={fenInput} onChange={e=>setFenInput(e.target.value)} placeholder={fen} /><button className="btn btn-sm !min-h-11" onClick={loadFen}>Load</button></div>
              <div className="text-xs font-semibold text-fg-3">PGN</div>
              <div className="flex gap-2"><input className="input min-w-0 flex-1" value={pgnInput} onChange={e=>setPgnInput(e.target.value)} placeholder="1. d4 Nf6 2. c4 ..." /><button className="btn btn-sm !min-h-11" onClick={loadPgn}>Load</button></div>
              {status && <div className="text-xs text-fg-3">{status}</div>}
            </div>
            <div className="card p-3 text-xs text-fg-2">
              <div className="font-semibold text-fg">Moves</div>
              <div className="mt-1 break-words">{sanHistory.length ? sanHistory.map((s,i)=>`${i%2===0?`${Math.floor(i/2)+1}. `:''}${s}`).join(' ') : <span className="text-fg-3">Starting position</span>}</div>
            </div>
          </div>

          <div className="grid gap-3 content-start">
            <div className="card grid gap-2 p-3">
              <div className="flex flex-wrap gap-2">
                <select className="input !w-auto" value={String(elo)} onChange={e=>setElo(e.target.value==='all'?'all':Number(e.target.value))}>
                  <option value="all">All Elo</option>
                  {[800,1000,1200,1400,1600,1800,2000,2200].map(r=><option key={r} value={r}>{r}</option>)}
                </select>
                <select className="input !w-auto" value={colorFilter} onChange={e=>setColorFilter(e.target.value as any)}>
                  <option value="all">All colors</option>
                  <option value="w">White</option>
                  <option value="b">Black</option>
                </select>
                <select className="input !w-auto" value={mode} onChange={e=>setMode(e.target.value as any)}>
                  <option value="position">Transpositions</option>
                  <option value="exact">Exact sequence</option>
                </select>
              </div>
              <div className="text-xs text-fg-3">{loading ? 'Searching…' : `${grouped.length} openings · ${grouped.reduce((a,g)=>a+g.lines.length,0)} matching lines`}</div>
            </div>

            <div className="card p-3">
              <div className="mb-2 font-semibold">Continuations</div>
              {continuations.length === 0 ? <div className="text-sm text-fg-3">No catalog continuations from this position.</div> : (
                <div className="grid gap-1.5">
                  {continuations.slice(0,12).map(c => (
                    <button key={c.uci} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg/30 px-3 py-2 text-left hover:bg-raise" onClick={() => playContinuation(c.uci)}>
                      <span className="font-semibold">{c.san || c.uci}</span>
                      <span className="text-xs text-fg-3">{c.count} lines · {[...c.openings].slice(0,2).join(', ')}{c.openings.size>2?` +${c.openings.size-2}`:''}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-2 text-xs text-fg-3">You can still play any legal move on the board.</div>
            </div>

            <div className="grid gap-2">
              {grouped.map(g => (
                <details key={g.opening.slug} className="card overflow-hidden" open={grouped.length<=3}>
                  <summary className="cursor-pointer list-none p-3 font-semibold">
                    <span className="mr-2">{g.opening.color==='w'?'♔':'♚'}</span>{g.opening.name}
                    <span className="ml-2 text-xs font-normal text-fg-3">{g.lines.length} lines</span>
                  </summary>
                  <div className="grid gap-2 border-t border-line p-3">
                    {g.lines.slice(0,20).map(({line, chapter, ratings, continuations: conts}) => (
                      <div key={line.id} className="rounded-lg border border-line/70 bg-bg/30 p-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium">{chapter?.title ? `${chapter.title} — ` : ''}{line.t || 'Line'}</div>
                            <div className="truncate text-xs text-fg-3">{line.san || '(start)'}</div>
                          </div>
                          <Link className="btn btn-sm !min-h-11" to={`/courses/${g.opening.slug}/lesson/${encodeURIComponent(line.lessonId)}`}>Open</Link>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {ratings.map(r => <span key={r} className="rounded-full bg-raise px-1.5 py-0.5 text-[10px] text-fg-2">{r}</span>)}
                          {conts.slice(0,4).map(c => <span key={c.uci} className="rounded-full bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">{c.san}</span>)}
                        </div>
                      </div>
                    ))}
                    {g.lines.length > 20 && <div className="text-xs text-fg-3">+{g.lines.length - 20} more lines</div>}
                  </div>
                </details>
              ))}
              {!loading && loadError && <div className="card p-4 text-sm text-fg-2">{loadError}</div>}
              {!loading && !loadError && grouped.length === 0 && <div className="card p-4 text-sm text-fg-3">No catalog match for this position. You can keep exploring legal moves.</div>}
            </div>
          </div>
        </div>
      )}

      {section === 'encyclopedia' && (
        <div className="grid gap-3">
          <input className="input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search openings..." />
          <div className="grid gap-2">
            {filteredEncy.map(o => (
              <Link key={o.slug} to={`/courses/${o.slug}`} className="card flex items-center justify-between gap-3 p-3 hover:bg-raise">
                <div>
                  <div className="font-semibold"><span className="mr-2">{o.color==='w'?'♔':'♚'}</span>{o.name}</div>
                  <div className="text-xs text-fg-3">{o.lineCount} lines · {o.chapterCount} chapters · {o.profiles.join(', ')}</div>
                </div>
                <span className="text-fg-3">›</span>
              </Link>
            ))}
            {filteredEncy.length === 0 && <div className="card p-4 text-sm text-fg-3">No openings loaded. Build/load the explore index.</div>}
          </div>
        </div>
      )}

      {section === 'traps' && <TrapsPanel />}

      {section === 'saved' && (
        <div className="grid gap-2">
          {saved.length === 0 ? <div className="card p-4 text-sm text-fg-3">No saved positions yet.</div> : saved.map(p => (
            <div key={p.id} className="card flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <div className="font-semibold truncate">{p.name}</div>
                <div className="truncate text-xs text-fg-3">{p.fen}</div>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-sm !min-h-11" onClick={() => { setHistory([p.fen]); setHistIdx(0); setFen(p.fen); setSanHistory([]); setSection('explorer') }}>Load</button>
                <button className="btn btn-sm !min-h-11" onClick={() => { const next=saved.filter(x=>x.id!==p.id); setSaved(next); saveSavedPositions(next) }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
