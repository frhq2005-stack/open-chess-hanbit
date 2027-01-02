import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MagnifyingGlass, X, Sword, Shield, BookOpen, Lightning, FunnelSimple, CaretRight } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { Panel, Segmented } from '../../ui/kit'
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

const DESCRIPTOR_TAGS = ['aggressive', 'tactical', 'positional', 'solid', 'sharp', 'simple', 'theory-heavy', 'beginner-friendly', 'sound', 'system', 'risky']

function tagLabel(tag: string) {
  return tag.replace(/-/g, ' ')
}

function FilterChip({ tag, active, onClick }: { tag: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative inline-flex min-h-9 min-w-0 items-center rounded-full border px-3 text-xs font-semibold capitalize transition-colors before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] ${
        active
          ? 'border-accent bg-accent text-[var(--on-accent)]'
          : 'border-line bg-panel-2 text-fg-2 hover:bg-raise hover:text-fg'
      }`}
    >
      {tagLabel(tag)}
    </button>
  )
}

function courseHay(c: CourseManifestEntry) {
  return `${c.name} ${c.slug} ${(c.tags ?? []).join(' ')} ${c.color === 'w' ? 'white' : 'black'}`.toLowerCase()
}

export function CourseCatalog() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState<CourseManifestEntry[] | null>(null)
  const [q, setQ] = useState('')
  const [side, setSide] = useState<'all' | 'w' | 'b'>('all')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  useEffect(() => { loadCourseManifest().then(setCourses).catch(() => setCourses([])) }, [])
  const groups = useTagGroups(t)

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (courses ?? []).filter((c) => {
      if (side !== 'all' && c.color !== side) return false
      if (activeTags.length > 0 && !activeTags.every((tag) => (c.tags ?? []).includes(tag))) return false
      if (!needle) return true
      return courseHay(c).includes(needle)
    })
  }, [courses, q, side, activeTags])

  const toggleTag = (tag: string) => setActiveTags((prev) => prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag])
  const clear = () => { setQ(''); setSide('all'); setActiveTags([]) }
  const hasFilters = !!q.trim() || side !== 'all' || activeTags.length > 0
  const showTagPanel = filtersOpen || activeTags.length > 0

  return (
    <div className="grid min-w-0 gap-3 overflow-x-hidden sm:grid-cols-2">
      <Panel className="grid min-w-0 gap-3 p-3">
        <div className="relative">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('courses.searchCourses', 'Search opening, style, name...')}
            className="input w-full !pl-10 !pr-10"
            type="search"
            aria-label={t('courses.searchCourses', 'Search courses')}
          />
          {q && (
            <button
              type="button"
              className="btn btn-ghost btn-icon absolute right-1 top-1/2 -translate-y-1/2 !h-8 !min-h-8 !w-8"
              onClick={() => setQ('')}
              aria-label={t('common.reset', 'Clear')}
            >
              <X size={16} weight="bold" />
            </button>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <Segmented
            label={t('traps.sideFilter', 'Filter by side')}
            value={side}
            onChange={setSide}
            options={[
              { value: 'all', label: t('common.all', 'All') },
              { value: 'w', label: <><PieceIcon piece="k" color="w" size={18} /> <span>{t('common.white')}</span></> },
              { value: 'b', label: <><PieceIcon piece="k" color="b" size={18} /> <span>{t('common.black')}</span></> },
            ]}
          />
          <button
            type="button"
            className={`btn btn-sm flex items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors ${activeTags.length > 0 ? 'btn-primary' : ''} min-w-0`}
            aria-expanded={showTagPanel}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <FunnelSimple size={16} weight="bold" aria-hidden="true" />
            {t('courses.filters', 'Filters')}
            {activeTags.length > 0 && <span className="tabular rounded-full bg-black/15 px-1.5 text-[11px]">{activeTags.length}</span>}
          </button>
        </div>

        {showTagPanel && (
          <div className="grid gap-2.5 border-t border-line pt-3">
            {groups.map((g) => (
              <div key={g.id} className="grid gap-1.5" style={{ minWidth: 0 }}>
                <span className="flex items-center gap-1.5 text-xs font-bold text-fg-3">{g.icon}{g.label}</span>
                <div className="flex flex-wrap gap-1.5" style={{ minWidth: 0 }}>
                  {g.tags.map((tag) => <FilterChip key={tag} tag={tag} active={activeTags.includes(tag)} onClick={() => toggleTag(tag)} />)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <div className="flex min-w-0 items-center justify-between gap-2 px-1 text-xs text-fg-3">
        <span className="tabular font-semibold">{courses ? `${filtered.length} / ${courses.length}` : '…'} {t('courses.courses', 'courses')}</span>
        {hasFilters && (
          <button type="button" className="btn btn-ghost btn-sm -my-1" onClick={clear}>
            {t('common.reset', 'Reset')}
          </button>
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-2.5">
        {filtered.map((course) => {
          const tags = (course.tags ?? []).filter((x) => DESCRIPTOR_TAGS.includes(x)).slice(0, 3)
          return (
            <Link key={course.slug} to={`/courses/${course.slug}`} className="group block rounded-ui-lg focus-visible:outline-2">
              <Panel className="flex items-center gap-3 p-3.5 transition-colors group-hover:bg-raise">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-2" aria-hidden="true">
                  <PieceIcon piece="k" color={course.color} size={28} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold leading-snug text-fg">{course.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-fg-3">
                    <span>{course.color === 'w' ? t('common.white') : t('common.black')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular">{course.profiles.length} {t('courses.levels', 'levels')}</span>
                  </div>
                  {tags.length > 0 && (
                    <div className="mt-1 truncate text-xs capitalize text-fg-2">
                      {tags.map(tagLabel).join(' · ')}
                    </div>
                  )}
                </div>
                <CaretRight size={20} className="shrink-0 text-fg-3" aria-hidden="true" />
              </Panel>
            </Link>
          )
        })}
      </div>

      {courses === null && <Panel className="p-4 text-sm text-fg-3">{t('common.loading', 'Loading...')}</Panel>}
      {courses !== null && filtered.length === 0 && (
        <Panel className="grid justify-items-center gap-3 p-6 text-center text-sm text-fg-3">
          <p>{t('courses.noResults', 'No matching courses.')}</p>
          <button type="button" className="btn btn-sm !min-h-11" onClick={clear}>{t('common.reset', 'Reset filters')}</button>
        </Panel>
      )}
    </div>
  )
}
