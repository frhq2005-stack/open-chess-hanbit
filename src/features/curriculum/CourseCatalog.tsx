import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { loadCourseManifest, type CourseManifestEntry } from './courseV2'

export function CourseCatalog() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState<CourseManifestEntry[]>([])
  const [q, setQ] = useState('')
  useEffect(() => { loadCourseManifest().then(setCourses).catch(() => setCourses([])) }, [])
  const sideLabel = (color: 'w' | 'b') => color === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')
  const [tag, setTag] = useState<string | null>(null)
  const allTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of courses) for (const t of c.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1)
    return [...counts.entries()].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0])).map(([t])=>t)
  }, [courses])
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return courses.filter((c) => {
      if (tag && !(c.tags ?? []).includes(tag)) return false
      if (!needle) return true
      const hay = `${c.name} ${c.slug} ${(c.tags ?? []).join(' ')}`.toLowerCase()
      return hay.includes(needle)
    })
  }, [courses, q, tag])

  return (
    <div className="grid min-w-0 gap-3 overflow-x-hidden">
      <p className="text-sm text-fg-2">{t('courses.intro', 'Structured opening courses with Elo profiles, guided lessons, and review.')}</p>
      <div className="relative">
        <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('courses.searchCourses', 'Search courses')} className="input w-full !pl-9" aria-label={t('courses.searchCourses', 'Search courses')} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${!tag ? 'bg-accent/15 text-accent ring-1 ring-accent/30' : 'bg-raise text-fg-2 hover:bg-raise-2'}`} onClick={() => setTag(null)}>All</button>
        {allTags.map((tname) => (
          <button key={tname} type="button" className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${tag===tname ? 'bg-accent/15 text-accent ring-1 ring-accent/30' : 'bg-raise text-fg-2 hover:bg-raise-2'}`} onClick={() => setTag(tag===tname ? null : tname)}>{tname.replace(/-/g,' ')}</button>
        ))}
      </div>
      <div className="text-xs text-fg-3">{filtered.length} / {courses.length}</div>
      {filtered.map((course) => (
        <Link key={course.slug} to={`/courses/${course.slug}`} className="card block overflow-hidden p-4 hover:bg-raise">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-raise-2">
                  <PieceIcon piece="k" color={course.color} size={28} />
                </span>
                <div className="min-w-0">
                  <div className="truncate font-bold">{course.name}</div>
                  <div className="text-xs text-fg-3">{sideLabel(course.color)} · {course.profiles.length} Elo profiles</div>
                </div>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-accent/15 px-2 py-1 text-[11px] font-semibold text-accent">
              {t('courses.course', 'Course')}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">{course.color === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')}</span>
            {(course.tags ?? []).map((tg) => (
              <span key={tg} className="rounded-full bg-panel-2 px-2 py-0.5 text-[11px] font-medium text-fg-2 capitalize">{tg.replace(/-/g,' ')}</span>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {course.profiles.map((r) => (
              <span key={r} className="rounded-full bg-raise px-2 py-0.5 text-[11px] text-fg-2">{r}</span>
            ))}
          </div>
        </Link>
      ))}
      {courses.length === 0 && <div className="card p-4 text-sm text-fg-3">{t('common.loading', 'Loading...')}</div>}
      {courses.length > 0 && filtered.length === 0 && <div className="card p-4 text-sm text-fg-3">{t('courses.noResults', 'No matching courses.')}</div>}
    </div>
  )
}
