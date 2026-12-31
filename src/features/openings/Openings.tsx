import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, Compass, GraduationCap, Crosshair } from '@phosphor-icons/react'
import { PageHeader } from '../../ui/kit'
import { useUrlState } from '../../ui/useUrlState'
import { dueSrsCount } from '../../srs/scheduler'
import { TrapsPanel } from '../traps/TrapsPanel'
import { ManualOpeningsPanel } from './ManualOpeningsPanel'
import { CourseCatalog } from '../curriculum/CourseCatalog'
import ExploreTab from '../explore/ExploreTab'

type Tab = 'explore' | 'mine' | 'courses' | 'traps'
const TABS: Tab[] = ['explore', 'mine', 'courses', 'traps']

export default function Openings() {
  const { t } = useTranslation()
  const [tab, setTab] = useUrlState<Tab>('tab', 'explore', TABS)
  const lessonDue = useLiveQuery(() => dueSrsCount('lesson'), []) ?? 0
  const trapDue = useLiveQuery(() => dueSrsCount('trap'), []) ?? 0

  return (
    <div className="mx-auto min-h-full max-w-5xl overflow-x-hidden pb-[calc(var(--dock-height,72px)+var(--inset-bottom)+28px)]">
      <PageHeader title={t('nav.openings')} />
      <div className="px-3 lg:px-6">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label={t('openings.manual.libraryTabs')}>
          {([
            ['explore', t('explore.title', 'Explore'), <Compass size={16} weight="bold" aria-hidden="true" />],
            ['mine', t('openings.manual.myOpenings'), <BookOpen size={16} weight="bold" aria-hidden="true" />],
            ['courses', t('courses.title', 'Courses'), <GraduationCap size={16} weight="bold" aria-hidden="true" />],
            ['traps', t('traps.title', 'Traps'), <Crosshair size={16} weight="bold" aria-hidden="true" />],
          ] as const).map(([value, label, icon]) => (
            <button
              key={value}
              id={`opening-tab-${value}`}
              role="tab"
              aria-selected={tab === value}
              aria-controls={`opening-panel-${value}`}
              className={`btn btn-sm !min-h-11 shrink-0 !rounded-full !px-3 whitespace-nowrap ${tab === value ? 'ring-1 ring-accent bg-raise text-fg' : ''}`}
              onClick={() => setTab(value)}
            >
              {icon}
              {label}
              {value === 'mine' && lessonDue > 0 ? <span className="ml-1 tabular text-xs opacity-80">{lessonDue}</span> : null}
              {value === 'traps' && trapDue > 0 ? <span className="ml-1 tabular text-xs opacity-80">{trapDue}</span> : null}
            </button>
          ))}
        </div>
      </div>
      <div
        id={`opening-panel-${tab}`}
        className="px-3 lg:px-6"
        role="tabpanel"
        aria-labelledby={`opening-tab-${tab}`}
      >
        {tab === 'explore' ? <ExploreTab /> : tab === 'mine' ? <ManualOpeningsPanel /> : tab === 'courses' ? <CourseCatalog /> : <TrapsPanel />}
      </div>
    </div>
  )
}
