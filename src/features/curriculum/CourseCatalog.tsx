import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { loadCourseManifest, type CourseManifestEntry } from './courseV2'

export function CourseCatalog() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState<CourseManifestEntry[]>([])
  const [q, setQ] = useState('')
  useEffect(() => { loadCourseManifest().then(setCourses).catch(() => setCourses([])) }, [])
  const sideLabel = (color: 'w' | 'b') => color === 'w' ? t('openings.white', 'White') : t('openings.black', 'Black')
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return courses
    return courses.filter((c) => c.name.toLowerCase().includes(needle) || c.slug.includes(needle))
  }, [courses, q])

  return (
    <div className="grid gap-3">
      <p className="text-sm text-fg-2">{t('courses.intro', 'Structured opening courses with Elo profiles, guided lessons, and review.')}</p>
      <div className="relative">
        <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('courses.searchCourses', 'Search courses')} className="input w-full !pl-9" aria-label={t('courses.searchCourses', 'Search courses')} />
      </div>
      <div className="text-xs text-fg-3">{filtered.length} / {courses.length}</div>
      {filtered.map((course) => (
        <Link key={course.slug} to={`/courses/${course.slug}`} className="card block p-4 hover:bg-raise">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-lg ${course.color === 'w' ? 'bg-amber-100 text-amber-900 dark:bg-amber-200/20 dark:text-amber-100' : 'bg-slate-700 text-slate-100'}`} aria-hidden="true">
                  {course.color === 'w' ? '♔' : '♚'}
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
