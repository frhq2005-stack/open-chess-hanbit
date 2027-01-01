import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, GraduationCap, Crosshair } from '@phosphor-icons/react'
import { PageHeader } from '../../ui/kit'
import { useUrlState } from '../../ui/useUrlState'
import { dueSrsCount } from '../../srs/scheduler'
import { TrapsPanel } from '../traps/TrapsPanel'
import { ManualOpeningsPanel } from './ManualOpeningsPanel'
import { CourseCatalog } from '../curriculum/CourseCatalog'

type Tab = 'mine' | 'courses' | 'traps'
const TABS: Tab[] = ['mine', 'courses', 'traps']

export default function Openings() {
  const { t } = useTranslation()
  const [tab, setTab] = useUrlState<Tab>('tab', 'courses', TABS)
  const lessonDue = useLiveQuery(() => dueSrsCount('lesson'), []) ?? 0
  const trapDue = useLiveQuery(() => dueSrsCount('trap'), []) ?? 0

  const tabs = [
    { value: 'courses', label: t('courses.title', 'Courses'), icon: <GraduationCap size={18} weight="bold" aria-hidden="true" />, due: 0 },
    { value: 'mine', label: t('openings.manual.myOpenings'), icon: <BookOpen size={18} weight="bold" aria-hidden="true" />, due: lessonDue },
    { value: 'traps', label: t('traps.title', 'Traps'), icon: <Crosshair size={18} weight="bold" aria-hidden="true" />, due: trapDue },
  ] as const

  return (
    <div className="mx-auto min-h-full max-w-5xl overflow-x-hidden pb-8">
      <PageHeader title={t('nav.openings')} sub={t('openings.hubIntro', 'Study openings by course, build your own lines, and learn traps that actually happen.')} />
      <div className="mb-4 px-4 lg:px-6">
        <div className="flex flex-col sm:flex-row gap-2 rounded-xl border border-line bg-panel-2 p-1" role="tablist" aria-label={t('openings.manual.libraryTabs')}>
          {tabs.map(({ value, label, icon, due }) => {
            const active = tab === value
            return (
              <button
                key={value}
                id={`opening-tab-${value}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`opening-panel-${value}`}
                className={`flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors sm:flex-1 sm:pr-3 sm:text-sm ${
                  active ? 'bg-accent text-[var(--on-accent)] shadow-sm' : 'text-fg-2 hover:bg-raise hover:text-fg'
                }`}
                onClick={() => setTab(value)}
              >
                <span className="shrink-0">{icon}</span>
                <span className="truncate">{label}</span>
                {due > 0 && (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 tabular text-[10px] font-bold leading-none ${
                      active ? 'bg-white/20 text-[var(--on-accent)]' : 'bg-accent text-[var(--on-accent)]'
                    }`}
                  >
                    {due}
                  </span>
                )}
              </button>
            )
          })}
          {tabs.length > 0 && (
            <div className="sm:mt-0 sm:ml-auto">
              <button
                type="button"
                onClick={() => setTab('courses')}
                className={`btn btn-ghost text-xs sm:text-sm rounded-full px-2.5 py-0.5 transition-colors hover:bg-raise hover:text-fg`}
                aria-label={t('common.reset', 'Reset')}
              >
                {t('common.reset', 'Reset')}
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        id={`opening-panel-${tab}`}
        className="px-4 lg:px-6"
        role="tabpanel"
        aria-labelledby={`opening-tab-${tab}`}
      >
        {tab === 'mine' ? <ManualOpeningsPanel /> : tab === 'traps' ? <TrapsPanel /> : <CourseCatalog />}
      </div>
    </div>
  )
}
