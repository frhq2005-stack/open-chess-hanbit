import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CaretDown, CaretRight, MagnifyingGlass } from '@phosphor-icons/react'
import { PageHeader, Panel } from '../../ui/kit'
import { loadCourseIndex, loadCourseManifest, loadCourseProfile, loadSelectedProfile, saveSelectedProfile, type CourseChapter, type CourseIndex, type CourseProfile } from './courseV2'
import { loadOpeningPuzzleManifest } from '../puzzles/puzzlesData'
import { CourseInsights } from './CourseInsights'
import { loadCourseLessons, type CourseLesson } from './courseV2'

function chapterLabel(ch: CourseChapter) {
  return ch.title || ch.metadata?.title || 'Chapter'
}

export default function CoursePage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation()
  const [index, setIndex] = useState<CourseIndex | null>(null)
  const [profile, setProfile] = useState<CourseProfile | null>(null)
  const [rating, setRating] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [openModules, setOpenModules] = useState<Set<string>>(new Set())
  const [openChapters, setOpenChapters] = useState<Set<string>>(new Set())
  const [hasPuzzles, setHasPuzzles] = useState(false)
  const [lessons, setLessons] = useState<Record<string, CourseLesson> | null>(null)
  const [courseTags, setCourseTags] = useState<string[]>([])
  const [matchups, setMatchups] = useState<{goodAgainst:{name:string;score:number}[]; badAgainst:{name:string;score:number}[]}>({goodAgainst:[],badAgainst:[]})

  useEffect(() => {
    let alive = true
    setIndex(null); setProfile(null); setError(null); setLessons(null)
    loadCourseIndex(slug).then((idx) => {
      if (!alive) return
      setIndex(idx)
      const available = Object.keys(idx.profiles).map(Number).sort((a, b) => a - b)
      setRating(loadSelectedProfile(slug, available))
    }).catch((e) => { if (alive) setError(String(e)) })
    loadOpeningPuzzleManifest().then((m) => { if (alive) setHasPuzzles(!!m?.packages?.some((p:any) => p.slug === slug)) }).catch(() => {})
    loadCourseLessons(slug).then((l) => { if (alive) setLessons(l) }).catch(() => {})
    loadCourseManifest().then((m) => { if (!alive) return; const c:any = m.find((x:any)=>x.slug===slug); setCourseTags(c?.tags ?? []); setMatchups({goodAgainst:c?.goodAgainst ?? [], badAgainst:c?.badAgainst ?? []}) }).catch(() => {})
    return () => { alive = false }
  }, [slug])

  useEffect(() => {
    if (!index || rating == null) return
    let alive = true
    setProfile(null)
    saveSelectedProfile(slug, rating)
    loadCourseProfile(slug, rating).then((p) => { if (alive) setProfile(p) }).catch((e) => { if (alive) setError(String(e)) })
    return () => { alive = false }
  }, [slug, index, rating])

  const available = useMemo(() => index ? Object.keys(index.profiles).map(Number).sort((a, b) => a - b) : [], [index])
  const q = query.trim().toLowerCase()

  const moduleRows = useMemo(() => {
    if (!profile) return []
    return profile.modules.map((mid) => {
      const mod = profile.chapters[mid]
      if (!mod) return null
      const children = (mod.children ?? []).map((cid) => profile.chapters[cid]).filter(Boolean) as CourseChapter[]
      return { id: mid, mod, children }
    }).filter(Boolean) as Array<{ id: string; mod: CourseChapter; children: CourseChapter[] }>
  }, [profile])

  function lessonCount(ch: CourseChapter) { return (ch.lessonIds ?? []).length }

  const chapterNumbers = useMemo(() => {
    if (!profile) return {} as Record<string, string>
    const out: Record<string, string> = {}
    const roots = (profile.modules || []).filter((id) => profile.chapters[id])
    const walk = (id: string, prefix: string) => {
      out[id] = prefix
      const kids = (profile.chapters[id]?.children || []).filter((cid) => profile.chapters[cid])
      kids.forEach((kid, i) => walk(kid, `${prefix}.${i + 1}`))
    }
    roots.forEach((id, i) => walk(id, `${i + 1}`))
    return out
  }, [profile])
  const num = (id: string) => chapterNumbers[id] ? `${chapterNumbers[id]}. ` : ''

  const filteredModules = useMemo(() => {
    if (!q) return moduleRows
    return moduleRows.map((m) => {
      const modMatch = !q || chapterLabel(m.mod).toLowerCase().includes(q)
      const children = m.children.filter((ch) => modMatch || chapterLabel(ch).toLowerCase().includes(q))
      if (modMatch || children.length > 0) return { ...m, children: modMatch ? m.children : children }
      return null
    }).filter(Boolean) as typeof moduleRows
  }, [moduleRows, q])

  const firstLessonId = useMemo(() => {
    if (!profile) return null
    for (const mid of profile.modules) {
      const mod = profile.chapters[mid]
      if (!mod) continue
      if (mod.lessonIds?.length) return mod.lessonIds[0]
      for (const cid of mod.children ?? []) {
        const ch = profile.chapters[cid]
        if (ch?.lessonIds?.length) return ch.lessonIds[0]
        for (const gid of ch?.children ?? []) {
          const g = profile.chapters[gid]
          if (g?.lessonIds?.length) return g.lessonIds[0]
        }
      }
    }
    return profile.lessonIds?.[0] ?? null
  }, [profile])

  const continueLessonId = useMemo(() => {
    if (!profile) return null
    try {
      const last = localStorage.getItem(`hanbit-course:${slug}:lastLesson`)
      if (last && profile.lessonIds?.includes(last)) return last
    } catch {}
    return firstLessonId
  }, [profile, slug, firstLessonId])

  useEffect(() => {
    if (q && filteredModules.length > 0) setOpenModules(new Set(filteredModules.slice(0, 3).map((m) => m.id)))
  }, [q, filteredModules])

  if (error) {
    const offline = (error || '').toLowerCase().includes('failed to fetch')
    return (
      <div className="mx-auto max-w-4xl p-4">
        <PageHeader title={slug} back="/openings?tab=courses" />
        <Panel className="grid gap-2 p-4">
          <div className="font-semibold">{offline ? 'Internet connection needed' : 'Could not load course'}</div>
          <div className="text-sm text-fg-2">{offline ? 'This course is not bundled on this device yet. Connect to the internet once to download it, then it will be available offline.' : error}</div>
        </Panel>
      </div>
    )
  }
  if (!index) return <div className="mx-auto max-w-4xl p-4"><Panel className="p-4">{t('common.loading', 'Loading...')}</Panel></div>

  const profileMeta = rating != null ? index.profiles[String(rating)] : null

  return (
    <div className="mx-auto max-w-4xl overflow-x-hidden pb-8">
      <PageHeader title={index.name} />
      <div className="grid gap-4 px-4 lg:px-6">
        <Panel className="grid gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-fg-2">{index.color === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')} · {t('courses.course', 'Course')}</div>
              <div className="mt-1 text-xs text-fg-3">{index.counts.lessons} lessons · {index.counts.positions} positions · {Object.keys(index.profiles).length} Elo profiles</div>
            </div>
            <div className="flex flex-wrap gap-1.5" aria-label={t('courses.profile', 'Elo profile')}>
              {available.map((r) => (
                <button key={r} type="button" className={`btn btn-sm !min-h-11 !rounded-full ${rating === r ? 'ring-1 ring-accent bg-raise text-fg' : ''}`} onClick={() => setRating(r)}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs text-fg-3">
            {t('courses.profileNote', 'Progress is saved per move, so switching Elo keeps what you already learned. Higher profiles may not include every lower-rated line.')}
          </div>
          {profileMeta && (
            <div className="flex flex-wrap gap-2 text-xs text-fg-2">
              <span className="rounded-full bg-raise px-2 py-1">{profileMeta.lessonCount} lessons</span>
              <span className="rounded-full bg-raise px-2 py-1">{profileMeta.modules.length} modules</span>
              {profileMeta.conflictCount > 0 && <span className="rounded-full bg-raise px-2 py-1">{profileMeta.conflictCount} choice points</span>}
            </div>
          )}
          {courseTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {courseTags.map((tg) => <span key={tg} className="rounded-full bg-panel-2 px-2.5 py-1 text-[11px] font-semibold text-fg-2 capitalize">{tg.replace(/-/g,' ')}</span>)}
            </div>
          )}
          {(matchups.goodAgainst.length > 0 || matchups.badAgainst.length > 0) && (
            <div className="grid gap-3 rounded-xl bg-panel-2 p-3 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-400"><span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />Scores well against</div>
                <div className="space-y-2">
                  {matchups.goodAgainst.map((m) => (
                    <div key={m.name} className="grid grid-cols-[1fr_auto] items-center gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm text-fg">{m.name}</div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line/70"><div className="h-full rounded-full bg-emerald-500" style={{width:`${Math.max(1,Math.min(3,m.score))/3*100}%`}} /></div>
                      </div>
                      <div className="flex gap-0.5">{[1,2,3].map(i => <span key={i} className={`h-1.5 w-3 rounded-full ${i<=m.score?'bg-emerald-500':'bg-line/70'}`} />)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-400"><span className="inline-block h-2 w-2 rounded-full bg-amber-400" />Challenging against</div>
                <div className="space-y-2">
                  {matchups.badAgainst.map((m) => (
                    <div key={m.name} className="grid grid-cols-[1fr_auto] items-center gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm text-fg">{m.name}</div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line/70"><div className="h-full rounded-full bg-amber-500" style={{width:`${Math.max(1,Math.min(3,m.score))/3*100}%`}} /></div>
                      </div>
                      <div className="flex gap-0.5">{[1,2,3].map(i => <span key={i} className={`h-1.5 w-3 rounded-full ${i<=m.score?'bg-amber-500':'bg-line/70'}`} />)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2 text-[11px] text-fg-3">Practical matchup guide (not an engine evaluation).</div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {continueLessonId && (
              <Link to={`/courses/${slug}/lesson/${encodeURIComponent(continueLessonId)}`} className="btn btn-primary w-fit">
                {localStorage.getItem(`hanbit-course:${slug}:lastLesson`) ? t('courses.continue', 'Continue') : t('curriculum.start', 'Start')}
              </Link>
            )}
            {hasPuzzles && <Link to={`/puzzles/opening/${encodeURIComponent(slug)}`} className="btn w-fit">{t('courses.practicePuzzles', 'Practice puzzles')}</Link>}
          </div>
        </Panel>

        <CourseInsights slug={slug} profile={profile} lessons={lessons} />

        <div className="relative">
          <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('courses.search', 'Search modules or variations')} className="input w-full !pl-9" aria-label={t('courses.search', 'Search modules or variations')} />
        </div>

        {!profile ? <Panel className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</Panel> : (
          <div className="grid gap-2">
            {filteredModules.map(({ id, mod, children }) => {
              const open = openModules.has(id) || !!q
              const total = lessonCount(mod) + children.reduce((n, c) => n + lessonCount(c), 0)
              return (
                <Panel key={id} className="overflow-hidden">
                  <button type="button" className="flex w-full items-center gap-3 p-4 text-left hover:bg-raise" onClick={() => setOpenModules((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })} aria-expanded={open}>
                    <span aria-hidden="true">{open ? <CaretDown size={18} className="shrink-0 text-fg-3" /> : <CaretRight size={18} className="shrink-0 text-fg-3" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{num(id)}{chapterLabel(mod)}</span>
                      <span className="block text-xs text-fg-3">{total} lessons</span>
                    </span>
                  </button>
                  {open && (
                    <div className="border-t border-line px-2 pb-2">
                      {/* direct module lessons */}
                      {mod.lessonIds?.length > 0 && (
                        <div className="px-2 py-2">
                          <LessonList slug={slug} chapters={[mod]} />
                        </div>
                      )}
                      {children.map((ch) => {
                        const chOpen = openChapters.has(chKey(profile, ch)) || !!q
                        const cid = chKey(profile, ch)
                        const grand = (ch.children ?? []).map((id) => profile.chapters[id]).filter(Boolean) as CourseChapter[]
                        return (
                          <div key={cid} className="mt-1 rounded-lg">
                            <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-raise" onClick={() => setOpenChapters((s) => { const n = new Set(s); if (n.has(cid)) n.delete(cid); else n.add(cid); return n })} aria-expanded={chOpen}>
                              <span aria-hidden="true">{chOpen ? <CaretDown size={14} className="shrink-0 text-fg-3" /> : <CaretRight size={14} className="shrink-0 text-fg-3" />}</span>
                              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{num(cid)}{chapterLabel(ch)}</span>
                              <span className="shrink-0 text-xs text-fg-3">{lessonCount(ch) + grand.reduce((n, g) => n + lessonCount(g), 0)}</span>
                            </button>
                            {chOpen && (
                              <div className="ml-4 border-l border-line pl-2">
                                <LessonList slug={slug} chapters={[ch]} />
                                {grand.map((g) => (
                                  <div key={chKey(profile, g)} className="mt-1">
                                    <div className="px-2 py-1 text-xs font-semibold text-fg-3">{num(chKey(profile, g))}{chapterLabel(g)}</div>
                                    <LessonList slug={slug} chapters={[g]} />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </Panel>
              )
            })}
            {filteredModules.length === 0 && <Panel className="p-4 text-sm text-fg-3">{t('courses.noResults', 'No matching modules or variations.')}</Panel>}
          </div>
        )}
      </div>
    </div>
  )
}

function chKey(profile: CourseProfile, ch: CourseChapter) {
  // chapters keyed by id in profile.chapters; find id
  const found = Object.entries(profile.chapters).find(([, v]) => v === ch)
  return found?.[0] ?? ch.title
}

function LessonList({ slug, chapters }: { slug: string; chapters: CourseChapter[] }) {
  const { t } = useTranslation()
  const lessons = chapters.flatMap((ch) => (ch.lessonIds ?? []).map((id) => ({ id, title: ch.title, level: ch.level })))
  if (lessons.length === 0) return null
  // show first N to avoid huge DOM; progressive disclosure
  const shown = lessons.slice(0, 120)
  return (
    <ul className="divide-y divide-line/60">
      {shown.map((l, i) => (
        <li key={`${l.id}-${i}`}>
          <Link to={`/courses/${slug}/lesson/${encodeURIComponent(l.id)}`} className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-raise">
            <span className="min-w-0 flex-1 truncate">{l.title}</span>
            <span className="shrink-0 text-[11px] text-fg-3">{l.level === 'chapter' ? t('courses.main', 'Main') : l.level === 'subchapter' ? t('courses.variation', 'Variation') : t('courses.subvariation', 'Sub-variation')}</span>
          </Link>
        </li>
      ))}
      {lessons.length > shown.length && <li className="px-2 py-2 text-xs text-fg-3">+{lessons.length - shown.length} more</li>}
    </ul>
  )
}
