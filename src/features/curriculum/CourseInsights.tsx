import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../../db/db'
import { Panel } from '../../ui/kit'
import type { CourseLesson, CourseProfile } from './courseV2'

type LessonStat = { studied: number; total: number; due: number; reps: number; lapses: number; mastered: number }
type PuzzleStat = { attempts: number; solved: number; accuracy: number; avgRating: number | null; last7: boolean[] }

function pct(n: number, d: number) { return d <= 0 ? 0 : Math.round((n / d) * 100) }

function Ring({ value, size = 72, stroke = 8, label }: { value: number; size?: number; stroke?: number; label: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const off = c * (1 - Math.max(0, Math.min(100, value)) / 100)
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="shrink-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-line" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-accent" strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-fg text-[14px] font-extrabold">{value}%</text>
      </svg>
      <div className="text-[11px] font-semibold text-fg-3">{label}</div>
    </div>
  )
}

function Bar({ value, max, tone = 'bg-accent' }: { value: number; max: number; tone?: string }) {
  const w = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100))
  return <div className="h-2 overflow-hidden rounded-full bg-panel-2"><div className={`h-full rounded-full ${tone}`} style={{ width: `${w}%` }} /></div>
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl bg-panel-2 px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-fg-3">{label}</div>
      <div className="mt-0.5 text-lg font-extrabold tabular text-fg">{value}</div>
      {sub && <div className="text-[11px] text-fg-3">{sub}</div>}
    </div>
  )
}

export function CourseInsights({ slug, profile, lessons }: { slug: string; profile: CourseProfile | null; lessons: Record<string, CourseLesson> | null }) {
  const [lessonStat, setLessonStat] = useState<LessonStat | null>(null)
  const [puzzleStat, setPuzzleStat] = useState<PuzzleStat | null>(null)
  const [gameHits, setGameHits] = useState<Array<{ id: string; date: number; result: string; white: string; black: string; opening?: string }>>([])

  const lessonIds = useMemo(() => {
    if (!profile) return [] as string[]
    return profile.lessonIds.filter((id) => lessons?.[id])
  }, [profile, lessons])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const now = Date.now()
      const total = lessonIds.length
      const rows = await db.srs.where('kind').equals('lesson').filter((r: any) => !r.deleted && r.openingId === slug).toArray().catch(() => [] as any[])
      const byRef = new Map(rows.map((r: any) => [r.refId, r]))
      let studied = 0, due = 0, reps = 0, lapses = 0, mastered = 0
      for (const id of lessonIds) {
        const r: any = byRef.get(`course:${slug}:${id}`)
        if (r) {
          studied++
          reps += Number(r.reps || 0)
          lapses += Number(r.lapses || 0)
          if ((r.interval || 0) >= 21) mastered++
          if ((r.due || 0) <= now) due++
        }
      }
      // include any lesson SRS rows not in selected profile (studied in other profile)
      for (const r of rows as any[]) {
        if (!lessonIds.includes(String(r.refId).replace(`course:${slug}:`, ''))) {
          // count toward reps only if not double-counted; studied total stays profile-based
        }
      }
      if (alive) setLessonStat({ studied, total, due, reps, lapses, mastered })
    })()
    return () => { alive = false }
  }, [slug, lessonIds])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const rows = await db.puzzleAttempts.where('date').above(0).reverse().filter((a: any) => !a.deleted && a.mode === 'opening' && a.theme === slug).limit(500).toArray().catch(() => [] as any[])
      const attempts = rows.length
      const solved = rows.filter((r: any) => r.solved).length
      const rated = rows.filter((r: any) => typeof r.rating === 'number')
      const avgRating = rated.length ? Math.round(rated.reduce((s: number, r: any) => s + r.rating, 0) / rated.length) : null
      const last7 = rows.slice(0, 12).map((r: any) => !!r.solved).reverse()
      if (alive) setPuzzleStat({ attempts, solved, accuracy: pct(solved, attempts), avgRating, last7 })
    })()
    return () => { alive = false }
  }, [slug])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const needle = slug.replace(/-/g, ' ').toLowerCase()
      const tokens = needle.split(/\s+/).filter((t) => t.length > 2)
      const games = await db.games.orderBy('date').reverse().limit(200).toArray().catch(() => [] as any[])
      const hits = games.filter((g: any) => {
        if (g.deleted) return false
        const name = String(g.opening || '').toLowerCase()
        if (!name) return false
        if (name.includes(needle)) return true
        // token overlap
        const score = tokens.filter((t) => name.includes(t)).length
        return tokens.length > 0 && score >= Math.min(2, tokens.length)
      }).slice(0, 6).map((g: any) => ({ id: g.id, date: g.date, result: g.result, white: g.white, black: g.black, opening: g.opening }))
      if (alive) setGameHits(hits)
    })()
    return () => { alive = false }
  }, [slug])

  const lessonPct = pct(lessonStat?.studied ?? 0, lessonStat?.total ?? 0)
  const puzzlePct = puzzleStat?.accuracy ?? 0

  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-line p-4">
        <h2 className="text-base font-extrabold">Your progress</h2>
        <p className="mt-0.5 text-sm text-fg-2">How your study and practice look for this opening.</p>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-fg">Lessons</div>
              <div className="text-xs text-fg-3">Studied in this level</div>
            </div>
            <Ring value={lessonPct} label="studied" />
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex justify-between text-xs text-fg-2"><span>Studied</span><span className="tabular font-semibold">{lessonStat?.studied ?? 0} / {lessonStat?.total ?? 0}</span></div>
            <Bar value={lessonStat?.studied ?? 0} max={lessonStat?.total ?? 0} />
            <div className="flex justify-between text-xs text-fg-2"><span>Mastered (21d+ interval)</span><span className="tabular font-semibold">{lessonStat?.mastered ?? 0}</span></div>
            <Bar value={lessonStat?.mastered ?? 0} max={lessonStat?.total ?? 0} tone="bg-emerald-500" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="Due" value={lessonStat?.due ?? 0} />
            <Stat label="Reviews" value={lessonStat?.reps ?? 0} sub="total reps" />
            <Stat label="Misses" value={lessonStat?.lapses ?? 0} sub="lapses" />
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-fg">Opening puzzles</div>
              <div className="text-xs text-fg-3">Course-side practice</div>
            </div>
            <Ring value={puzzlePct} label="accuracy" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="Tried" value={puzzleStat?.attempts ?? 0} />
            <Stat label="Solved" value={puzzleStat?.solved ?? 0} />
            <Stat label="Wrong" value={Math.max(0, (puzzleStat?.attempts ?? 0) - (puzzleStat?.solved ?? 0))} />
          </div>
          <div className="mt-3 rounded-xl bg-panel-2 px-3 py-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-fg-3">
              <span>Recent results</span>
              <span className="normal-case text-fg-3">{puzzleStat?.avgRating ? `avg puzzle ${puzzleStat.avgRating}` : 'no attempts yet'}</span>
            </div>
            <div className="mt-2 flex items-end gap-1.5">
              {(puzzleStat?.last7?.length ? puzzleStat.last7 : [null, null, null, null, null, null]).map((v, i) => (
                <div key={i} className={`h-8 flex-1 rounded-md ${v === null ? 'bg-line/60' : v ? 'bg-emerald-500' : 'bg-rose-500/70'}`} title={v === null ? 'No attempt' : v ? 'Solved' : 'Missed'} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-fg-3"><span>older</span><span>newer</span></div>
          </div>
        </div>
      </div>

      <div className="border-t border-line p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-fg">From your games</div>
            <div className="text-xs text-fg-3">Reviewed/imported games that reached this opening</div>
          </div>
          <Link to="/games" className="text-xs font-semibold text-accent">All games</Link>
        </div>
        {gameHits.length === 0 ? (
          <div className="mt-3 rounded-xl bg-panel-2 px-3 py-3 text-sm text-fg-2">No matching games found yet. Import or play games, then review them to see where this opening went wrong.</div>
        ) : (
          <div className="mt-3 space-y-2">
            {gameHits.map((g) => (
              <Link key={g.id} to={`/review/${g.id}`} className="flex items-center justify-between gap-3 rounded-xl bg-panel-2 px-3 py-2 hover:bg-raise">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-fg">{g.white} vs {g.black}</div>
                  <div className="truncate text-[11px] text-fg-3">{g.opening || 'Opening'} · {new Date(g.date).toLocaleDateString()}</div>
                </div>
                <div className="shrink-0 rounded-md bg-panel px-2 py-1 text-xs font-bold text-fg-2">{g.result}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Panel>
  )
}
