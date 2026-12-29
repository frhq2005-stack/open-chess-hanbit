import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '../../ui/kit'
import { useUrlState } from '../../ui/useUrlState'
import { dueSrsCount } from '../../srs/scheduler'
import { TrapsPanel } from '../traps/TrapsPanel'
import { ManualOpeningsPanel } from './ManualOpeningsPanel'

type Tab = 'mine' | 'traps'
const TABS: Tab[] = ['mine', 'traps']

export default function Openings() {
  const { t } = useTranslation()
  const [tab, setTab] = useUrlState<Tab>('tab', 'mine', TABS)
  const lessonDue = useLiveQuery(() => dueSrsCount('lesson'), []) ?? 0
  const trapDue = useLiveQuery(() => dueSrsCount('trap'), []) ?? 0

  return (
    <div className="mx-auto min-h-full max-w-5xl pb-[calc(var(--dock-height,72px)+var(--inset-bottom)+28px)]">
      <PageHeader title={t('nav.openings')} />
      <div className="px-3 lg:px-6">
        <div className="mb-3 flex gap-2" role="tablist" aria-label={t('openings.manual.libraryTabs')}>
          {([
            ['mine', t('openings.manual.myOpenings')],
            ['traps', t('traps.title', 'Traps')],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              id={`opening-tab-${value}`}
              role="tab"
              aria-selected={tab === value}
              aria-controls={`opening-panel-${value}`}
              className={`btn btn-sm flex-1 !rounded-full !px-3 ${tab === value ? 'ring-1 ring-accent bg-raise text-fg' : ''}`}
              onClick={() => setTab(value)}
            >
              {label}
              {value === 'mine' && lessonDue > 0 ? ` · ${lessonDue}` : null}
              {value === 'traps' && trapDue > 0 ? ` · ${trapDue}` : null}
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
        {tab === 'mine' ? <ManualOpeningsPanel /> : <TrapsPanel />}
      </div>
    </div>
  )
}
