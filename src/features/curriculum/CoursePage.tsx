import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CaretDown, CaretRight, MagnifyingGlass, BookOpen, Target, TreeStructure, Sword } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { PageHeader, Panel } from '../../ui/kit'
import { loadCourseIndex, loadCourseManifest, loadCourseProfile, loadSelectedProfile, saveSelectedProfile, type CourseChapter, type CourseIndex, type CourseProfile } from './courseV2'
import { loadOpeningPuzzleManifest } from '../puzzles/puzzlesData'
import { CourseInsights } from './CourseInsights'
import { loadCourseLessons, type CourseLesson } from './courseV2'

function chapterLabel(ch: CourseChapter) {
  return ch.title || ch.metadata?.title || 'Chapter'
}

type LineKind = 'main' | 'common' | 'side' | 'rare'
function lineKind(depth: number, indexInParent: number, lessonTotal: number): LineKind {
  if (depth === 0) return 'main'
  if (depth === 1 && indexInParent === 0) return 'common'
  if (depth === 1) return lessonTotal >= 8 ? 'common' : 'side'
  if (indexInParent === 0 && lessonTotal >= 4) return 'side'
  return 'rare'
}
const KIND_META: Record<LineKind, { dot: string; text: string; label: string; icon: string }> = {
  main:   { dot: 'bg-emerald-400', text: 'text-emerald-300', label: 'Main',   icon: '●' },
  common: { dot: 'bg-sky-400',     text: 'text-sky-300',     label: 'Common', icon: '◆' },
  side:   { dot: 'bg-amber-400',   text: 'text-amber-300',   label: 'Side',   icon: '◇' },
  rare:   { dot: 'bg-fg-3',        text: 'text-fg-3',        label: 'Rare',   icon: '·' },
}

const TAG_TONE: Record<string, string> = {
  aggressive: 'bg-amber-500/15 text-amber-200 ring-amber-400/25',
  tactical: 'bg-orange-500/15 text-orange-200 ring-orange-400/25',
  positional: 'bg-sky-500/15 text-sky-200 ring-sky-400/25',
  solid: 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/25',
  simple: 'bg-lime-500/15 text-lime-200 ring-lime-400/25',
  'theory-heavy': 'bg-violet-500/15 text-violet-200 ring-violet-400/25',
  'beginner-friendly': 'bg-green-500/15 text-green-200 ring-green-400/25',
  sound: 'bg-teal-500/15 text-teal-200 ring-teal-400/25',
  classical: 'bg-slate-400/15 text-slate-200 ring-slate-300/25',
  risky: 'bg-rose-500/15 text-rose-200 ring-rose-400/25',
  sharp: 'bg-red-500/15 text-red-200 ring-red-400/25',
  system: 'bg-cyan-500/15 text-cyan-200 ring-cyan-400/25',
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

  // open first module by default once profile loads
  useEffect(() => {
    if (profile && !q && openModules.size === 0 && moduleRows[0]) setOpenModules(new Set([moduleRows[0].id]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.rating])

  if (error) {
    const offline = (error || '').toLowerCase().includes('failed to fetch')
    return (
      <div className="mx-auto max-w-4xl p-4">
        <PageHeader title={slug} back="/openings?tab=courses" />
        <Panel className="grid gap-2 p-4">
          <div className="font-semibold">{offline ? 'Internet connection needed' : 'Could not load course'}</div>
          <div className="text-sm text-fg-2">{offline ? 'Connect to the internet once to download this course. After that it works offline.' : error}</div>
        </Panel>
      </div>
    )
  }
  if (!index) return <div className="mx-auto max-w-4xl p-4"><Panel className="p-4">{t('common.loading', 'Loading...')}</Panel></div>

  const profileMeta = rating != null ? index.profiles[String(rating)] : null
  const sideLabel = index.color === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')

  return (
    <div className="mx-auto max-w-4xl overflow-x-hidden pb-8">
      <PageHeader title={index.name} />
      <div className="grid gap-4 px-4 lg:px-6">

        {/* Hero / summary */}
        <Panel className="overflow-hidden">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 p-4">
            {/* Course overview */}
            <div>
              <div className="flex items-start gap-3">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-raise-2 ring-1 ring-line/50">
                  <PieceIcon piece="k" color={index.color} size={34} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">{sideLabel}</span>
                    <span className="text-[11px] text-fg-3">{t('courses.course', 'Course')}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {courseTags.map((tg) => <span key={tg} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide capitalize ring-1 ${TAG_TONE[tg] ?? 'bg-raise text-fg-2 ring-line/30'}`}>{tg.replace(/-/g,' ')}</span>)}
                  </div>
                </div>
              </div>

              {/* Key facts */}
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="rounded-xl bg-panel-2 p-3 text-center">
                  <BookOpen size={18} className="mx-auto text-accent" aria-hidden="true" />
                  <div className="mt-1 text-lg font-bold tabular-nums leading-none">{index.counts.lessons}</div>
                  <div className="mt-1 text-[10px] font-medium text-fg-3">{t('courses.lessons', 'Lessons')}</div>
                </div>
                <div className="rounded-xl bg-panel-2 p-3 text-center">
                  <TreeStructure size={18} className="mx-auto text-accent" aria-hidden="true" />
                  <div className="mt-1 text-lg font-bold tabular-nums leading-none">{index.counts.positions}</div>
                  <div className="mt-1 text-[10px] font-medium text-fg-3">{t('courses.positions', 'Positions')}</div>
                </div>
                <div className="rounded-xl bg-panel-2 p-3 text-center">
                  <Target size={18} className="mx-auto text-accent" aria-hidden="true" />
                  <div className="mt-1 text-lg font-bold tabular-nums leading-none">{Object.keys(index.profiles).length}</div>
                  <div className="mt-1 text-[10px] font-medium text-fg-3">{t('courses.levels', 'Levels')}</div>
                </div>
              </div>

              {/* Level selector */}
              <div className="mt-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-fg-3">
                  {t('courses.profile', 'Your level')}
                  {profileMeta && <span>{profileMeta.lessonCount} lessons · {profileMeta.modules.length} modules</span>}
                </div>
                <div className="flex flex-wrap gap-1.5" aria-label={t('courses.profile', 'Elo profile')}>
                  {available.map((r) => (
                    <button key={r} type="button" aria-pressed={rating === r} className={`btn btn-sm !min-h-11 !rounded-full ${rating === r ? 'ring-1 ring-accent bg-raise text-fg' : ''}`} onClick={() => setRating(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {continueLessonId && (
                  <Link to={`/courses/${slug}/lesson/${encodeURIComponent(continueLessonId)}`} className="btn btn-primary w-fit min-h-11">
                    {localStorage.getItem(`hanbit-course:${slug}:lastLesson`) ? t('courses.continue', 'Continue') : t('curriculum.start', 'Start')}
                  </Link>
                )}
                {hasPuzzles && <Link to={`/puzzles/opening/${encodeURIComponent(slug)}`} className="btn w-fit min-h-11">{t('courses.practicePuzzles', 'Practice puzzles')}</Link>}
              </div>
            </div>

            {/* Matchups */}
            {(matchups.goodAgainst.length > 0 || matchups.badAgainst.length > 0) && (
              <Panel className="p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Sword size={16} className="text-fg-2" aria-hidden="true" />
                  <h2 className="text-sm font-bold">{t('courses.matchups', 'Matchups')}</h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-emerald-400">
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />{t('courses.goodAgainst', 'Good against')}
                    </div>
                    <div className="space-y-2">
                      {matchups.goodAgainst.map((m) => (
                        <div key={m.name} className="grid grid-cols-[1fr_auto] items-center gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm text-fg">{m.name}</div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line/70" aria-hidden="true"><div className="h-full rounded-full bg-emerald-500" style={{width:`${Math.max(1,Math.min(3,m.score))/3*100}%`}} /></div>
                          </div>
                          <div className="flex gap-0.5" aria-label={`${m.score} / 3`}>{[1,2,3].map(i => <span key={i} className={`h-1.5 w-3 rounded-full ${i<=m.score?'bg-emerald-500':'bg-line/70'}`} />)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-amber-400">
                      <span className="inline-block h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />{t('courses.badAgainst', 'Tough against')}
                    </div>
                    <div className="space-y-2">
                      {matchups.badAgainst.map((m) => (
                        <div key={m.name} className="grid grid-cols-[1fr_auto] items-center gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm text-fg">{m.name}</div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line/70" aria-hidden="true"><div className="h-full rounded-full bg-amber-500" style={{width:`${Math.max(1,Math.min(3,m.score))/3*100}%`}} /></div>
                          </div>
                          <div className="flex gap-0.5" aria-label={`${m.score} / 3`}>{[1,2,3].map(i => <span key={i} className={`h-1.5 w-3 rounded-full ${i<=m.score?'bg-amber-500':'bg-line/70'}`} />)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>
            )}

            <CourseInsights slug={slug} profile={profile} lessons={lessons} />
          </div>
        </Panel>

        {/* Chapters */}
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">{t('courses.chapters', 'Chapters')}</h2>
            <div className="flex items-center gap-2 text-[10px] text-fg-3">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />{t('courses.main', 'Main')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-400" />{t('courses.common', 'Common')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />{t('courses.side', 'Side')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-fg-3" />{t('courses.rare', 'Rare')}</span>
            </div>
          </div>

          <div className="relative">
            <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('courses.search', 'Search modules or variations')} className="input w-full !pl-9" aria-label={t('courses.search', 'Search modules or variations')} />
          </div>

          {!profile ? <Panel className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</Panel> : (
            <div className="grid gap-2">
              {filteredModules.map(({ id, mod, children }, modIndex) => {
                const open = openModules.has(id) || !!q
                const total = lessonCount(mod) + children.reduce((n, c) => n + lessonCount(c), 0)
                const kind = lineKind(0, modIndex, total)
                const meta = KIND_META[kind]
                return (
                  <Panel key={id} className="overflow-hidden">
                    <button type="button" className="flex w-full items-center gap-3 p-3.5 text-left hover:bg-raise" onClick={() => setOpenModules((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })} aria-expanded={open}>
                      <span aria-hidden="true">{open ? <CaretDown size={18} className="shrink-0 text-fg-3" /> : <CaretRight size={18} className="shrink-0 text-fg-3" />}</span>
                      <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{num(id)}{chapterLabel(mod)}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-[11px] text-fg-3">
                          <span className={meta.text}>{t(`courses.kind.${kind}`, meta.label)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{total} {t('courses.lessonsShort', 'lessons')}</span>
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-raise px-2 py-0.5 text-[11px] font-semibold tabular-nums text-fg-2">{total}</span>
                    </button>
                    {open && (
                      <div className="border-t border-line px-2 pb-2">
                        {mod.lessonIds?.length > 0 && (
                          <div className="px-2 py-2">
                            <LessonList slug={slug} chapters={[mod]} depth={0} indexInParent={0} />
                          </div>
                        )}
                        {children.map((ch, childIndex) => {
                          const cid = chKey(profile, ch)
                          const chOpen = openChapters.has(cid) || !!q
                          const grand = (ch.children ?? []).map((id) => profile.chapters[id]).filter(Boolean) as CourseChapter[]
                          const chTotal = lessonCount(ch) + grand.reduce((n, g) => n + lessonCount(g), 0)
                          const chKind = lineKind(1, childIndex, chTotal)
                          const chMeta = KIND_META[chKind]
                          return (
                            <div key={cid} className="mt-1 rounded-lg">
                              <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-raise" onClick={() => setOpenChapters((s) => { const n = new Set(s); if (n.has(cid)) n.delete(cid); else n.add(cid); return n })} aria-expanded={chOpen}>
                                <span aria-hidden="true">{chOpen ? <CaretDown size={14} className="shrink-0 text-fg-3" /> : <CaretRight size={14} className="shrink-0 text-fg-3" />}</span>
                                <span className={`h-2 w-2 shrink-0 rounded-full ${chMeta.dot}`} aria-hidden="true" />
                                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{num(cid)}{chapterLabel(ch)}</span>
                                <span className={`shrink-0 text-[10px] font-semibold ${chMeta.text}`}>{t(`courses.kind.${chKind}`, chMeta.label)}</span>
                                <span className="shrink-0 text-xs tabular-nums text-fg-3">{chTotal}</span>
                              </button>
                              {chOpen && (
                                <div className="ml-4 border-l border-line pl-2">
                                  <LessonList slug={slug} chapters={[ch]} depth={1} indexInParent={childIndex} />
                                  {grand.map((g, gi) => {
                                    const gid = chKey(profile, g)
                                    const gTotal = lessonCount(g)
                                    const gKind = lineKind(2, gi, gTotal)
                                    const gMeta = KIND_META[gKind]
                                    return (
                                      <div key={gid} className="mt-1">
                                        <div className="flex items-center gap-2 px-2 py-1.5">
                                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${gMeta.dot}`} aria-hidden="true" />
                                          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-fg-2">{num(gid)}{chapterLabel(g)}</span>
                                          <span className={`shrink-0 text-[10px] ${gMeta.text}`}>{t(`courses.kind.${gKind}`, gMeta.label)}</span>
                                        </div>
                                        <LessonList slug={slug} chapters={[g]} depth={2} indexInParent={gi} />
                                      </div>
                                    )
                                  })}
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
    </div>
  )
}

function chKey(profile: CourseProfile, ch: CourseChapter) {
  const found = Object.entries(profile.chapters).find(([, v]) => v === ch)
  return found?.[0] ?? ch.title
}

function LessonList({ slug, chapters, depth, indexInParent }: { slug: string; chapters: CourseChapter[]; depth: number; indexInParent: number }) {
  const { t } = useTranslation()
  const lessons = chapters.flatMap((ch) => (ch.lessonIds ?? []).map((id) => ({ id, title: ch.title, level: ch.level })))
  if (lessons.length === 0) return null
  const shown = lessons.slice(0, 120)
  return (
    <ul className="divide-y divide-line/60">
      {shown.map((l, i) => {
        const kind = lineKind(depth, indexInParent + i, lessons.length - i)
        const meta = KIND_META[kind]
        return (
          <li key={`${l.id}-${i}`}>
            <Link to={`/courses/${slug}/lesson/${encodeURIComponent(l.id)}`} className="flex min-h-11 items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-raise">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{l.title}</span>
              <span className={`shrink-0 text-[10px] font-medium ${meta.text}`}>{t(`courses.kind.${kind}`, meta.label)}</span>
            </Link>
          </li>
        )
      })}
      {lessons.length > shown.length && <li className="px-2 py-2 text-xs text-fg-3">+{lessons.length - shown.length}</li>}
    </ul>
  )
}