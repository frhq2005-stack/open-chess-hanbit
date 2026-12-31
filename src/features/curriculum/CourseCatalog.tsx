import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MagnifyingGlass, X, Sword, Shield, BookOpen, Lightning, TreeStructure, FunnelSimple } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { loadCourseManifest, type CourseManifestEntry } from './courseV2'

type TagGroup = { id: string; label: string; icon: ReactNode; tags: string[] }

function useTagGroups(t: (k: string, d: string) => string): TagGroup[] {
  return [
    { id: 'style', label: t('courses.tag.style', 'Style'), icon: <Sword size={14} weight="bold" aria-hidden="true" />, tags: ['aggressive', 'tactical', 'positional', 'solid'] },
    { id: 'effort', label: t('courses.tag.effort', 'Effort'), icon: <BookOpen size={14} weight="bold" aria-hidden="true" />, tags: ['simple', 'theory-heavy'] },
    { id: 'level', label: t('courses.tag.level', 'Level'), icon: <Shield size={14} weight="bold" aria-hidden="true" />, tags: ['beginner-friendly', 'sound', 'classical'] },
    { id: 'risk', label: t('courses.tag.risk', 'Risk'), icon: <Lightning size={14} weight="bold" aria-hidden="true" />, tags: ['risky', 'system'] },
  ]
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

function TagPill({ tag, active, onClick }: { tag: string; active: boolean; onClick: () => void }) {
  const tone = TAG_TONE[tag] ?? 'bg-raise text-fg-2 ring-line/40'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-11 items-center rounded-full px-2.5 text-[11px] font-semibold capitalize ring-1 transition-colors ${tone} ${active ? 'ring-2 brightness-125' : 'opacity-85 hover:opacity-100'}`}
    >
      {tag.replace(/-/g, ' ')}
    </button>
  )
}

function courseHay(c: CourseManifestEntry) {
  return `${c.name} ${c.slug} ${(c.tags ?? []).join(' ')} ${c.color === 'w' ? 'white' : 'black'}`.toLowerCase()
}

export function CourseCatalog() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState<CourseManifestEntry[]>([])
  const [q, setQ] = useState('')
  const [side, setSide] = useState<'all' | 'w' | 'b'>('all')
  const [activeTags, setActiveTags] = useState<string[]>([])
  useEffect(() => { loadCourseManifest().then(setCourses).catch(() => setCourses([])) }, [])
  const groups = useTagGroups(t)

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return courses.filter((c) => {
      if (side !== 'all' && c.color !== side) return false
      if (activeTags.length > 0 && !activeTags.every((tag) => (c.tags ?? []).includes(tag))) return false
      if (!needle) return true
      return courseHay(c).includes(needle)
    })
  }, [courses, q, side, activeTags])

  const toggleTag = (tag: string) => setActiveTags((prev) => prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag])
  const clear = () => { setQ(''); setSide('all'); setActiveTags([]) }
  const hasFilters = q.trim() || side !== 'all' || activeTags.length > 0

  return (
    <div className="grid min-w-0 gap-4 overflow-x-hidden">
      <div className="grid gap-1">
        <p className="text-sm text-fg-2">{t('courses.intro', 'Structured opening courses with guided lessons and review.')}</p>
      </div>

      {/* Search + side filter */}
      <div className="grid gap-2">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('courses.searchCourses', 'Search opening, style, name...')} className="input w-full !pl-9 !pr-9" aria-label={t('courses.searchCourses', 'Search courses')} />
            {q && <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-fg-3 hover:text-fg" onClick={() => setQ('')} aria-label={t('common.clear', 'Clear')}><X size={14} weight="bold" /></button>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-fg-3"><FunnelSimple size={13} weight="bold" aria-hidden="true" />{t('common.filter', 'Filter')}</span>
          {(['all','w','b'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={side===v} onClick={() => setSide(v)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold ring-1 ${side===v ? 'bg-accent/15 text-accent ring-accent/30' : 'bg-raise text-fg-2 ring-line/30 hover:bg-raise-2'}`}>
              {v === 'all' ? t('common.all', 'All') : <><span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center"><PieceIcon piece="k" color={v} size={16} /></span>{v === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')}</>}
            </button>
          ))}
          {hasFilters && <button type="button" className="ml-auto inline-flex min-h-11 items-center px-2 text-[11px] font-semibold text-fg-3 hover:text-fg" onClick={clear}>{t('common.clear', 'Clear')}</button>}
        </div>

        {/* Tag categories */}
        <div className="grid gap-2 rounded-xl border border-line/70 bg-panel/40 p-3">
          {groups.map((g) => (
            <div key={g.id} className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex min-w-[72px] items-center gap-1 text-[11px] font-semibold text-fg-3">{g.icon}{g.label}</span>
              {g.tags.map((tag) => <TagPill key={tag} tag={tag} active={activeTags.includes(tag)} onClick={() => toggleTag(tag)} />)}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-fg-3">
        <span>{filtered.length} / {courses.length} {t('courses.courses', 'courses')}</span>
        {activeTags.length > 0 && <span className="truncate">{activeTags.map((x)=>x.replace(/-/g,' ')).join(' + ')}</span>}
      </div>

      <div className="grid gap-2">
        {filtered.map((course) => {
          const tags = course.tags ?? []
          const style = tags.filter((x) => ['aggressive','tactical','positional','solid','sharp'].includes(x)).slice(0,2)
          const effort = tags.find((x) => ['simple','theory-heavy'].includes(x))
          const risk = tags.find((x) => ['risky','sound','beginner-friendly'].includes(x))
          return (
            <Link key={course.slug} to={`/courses/${course.slug}`} className="card block overflow-hidden p-3.5 hover:bg-raise">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-raise-2 ring-1 ring-line/50">
                  <PieceIcon piece="k" color={course.color} size={28} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-bold leading-tight">{course.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-fg-3">
                        <span className="inline-flex items-center gap-1">{course.color === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1"><TreeStructure size={12} aria-hidden="true" />{course.profiles.length} {t('courses.levels', 'levels')}</span>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-accent/12 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-accent">{t('courses.open', 'Open')}</span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {style.map((tg) => <span key={tg} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ${TAG_TONE[tg] ?? 'bg-raise text-fg-2 ring-line/30'}`}>{tg.replace(/-/g,' ')}</span>)}
                    {effort && <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ${TAG_TONE[effort] ?? 'bg-raise text-fg-2 ring-line/30'}`}>{effort.replace(/-/g,' ')}</span>}
                    {risk && <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ${TAG_TONE[risk] ?? 'bg-raise text-fg-2 ring-line/30'}`}>{risk.replace(/-/g,' ')}</span>}
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 overflow-hidden">
                    {course.profiles.slice(0,4).map((r) => (
                      <span key={r} className="rounded bg-raise px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-fg-3">{r}</span>
                    ))}
                    {course.profiles.length > 4 && <span className="text-[10px] text-fg-3">+{course.profiles.length - 4}</span>}
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {courses.length === 0 && <div className="card p-4 text-sm text-fg-3">{t('common.loading', 'Loading...')}</div>}
      {courses.length > 0 && filtered.length === 0 && <div className="card grid gap-2 p-4 text-sm text-fg-3"><p>{t('courses.noResults', 'No matching courses.')}</p><button type="button" className="btn btn-sm !min-h-11 w-fit" onClick={clear}>{t('common.clear', 'Clear filters')}</button></div>}
    </div>
  )
}
