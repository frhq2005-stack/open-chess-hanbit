import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader, Panel, RowChevron } from '../../ui/kit'
import { HubTabs } from '../../ui/HubTabs'
import { useUrlState } from '../../ui/useUrlState'
import { db } from '../../db/db'
import OpeningLibrary from './OpeningLibrary'
import { TrapsPanel } from '../traps/TrapsPanel'
import { dueSrsCount } from '../../srs/scheduler'

type Tab = 'library' | 'traps' | 'repertoire'
const TABS: Tab[] = ['library', 'traps', 'repertoire']

export default function Openings() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [tab, setTab] = useUrlState<Tab>('tab', 'library', TABS)
  const repertoireDue = useLiveQuery(async () => {
    const now = Date.now()
    return db.repertoire.where('due').belowOrEqual(now).filter((r) => !r.deleted).count()
  }, []) ?? 0
  const openingLeaks = useLiveQuery(() => dueSrsCount('opening'), []) ?? 0
  const trapLeaks = useLiveQuery(() => dueSrsCount('trap'), []) ?? 0

  useEffect(() => {
    if (!TABS.includes(tab)) setTab('library')
  }, [tab, setTab])

  const dueLabel = useMemo(() => repertoireDue + openingLeaks + trapLeaks, [repertoireDue, openingLeaks, trapLeaks])

  return (
    <div className="mx-auto min-h-full max-w-5xl pb-[calc(var(--dock-height,72px)+var(--inset-bottom)+28px)]">
      <PageHeader title={t('nav.openings')} />
      <div className="px-3 lg:px-6">
        <HubTabs
          ariaLabel={t('nav.study')}
          tabs={[
            { to: '/lessons', label: t('nav.learn'), end: true },
            { to: '/openings', label: t('nav.openings') },
            { to: '/endgames', label: t('endgames.title', 'Endgames') },
            { to: '/curriculum', label: t('curriculum.title', 'Path') },
            { to: '/puzzles', label: t('nav.puzzles', 'Puzzles') },
          ]}
        />
        <div className="flex gap-2 overflow-x-auto pb-3">
          {([
            ['library', t('openingLib.title')],
            ['traps', t('traps.title', 'Traps')],
            ['repertoire', t('openings.myRepertoire', 'My repertoire')],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              className={`btn btn-sm shrink-0 !rounded-full !px-3 ${tab === value ? 'btn-primary' : ''}`}
              onClick={() => setTab(value)}
            >
              {label}
              {value === 'repertoire' && dueLabel > 0 ? ` · ${dueLabel}` : null}
              {value === 'traps' && trapLeaks > 0 ? ` · ${trapLeaks}` : null}
            </button>
          ))}
        </div>
      </div>

      {tab === 'library' && (
        <div className="px-3 lg:px-6">
          <OpeningLibrary onShow={(sans, _color, packId) => navigate(`/openings/lesson/${packId}?line=${encodeURIComponent(sans.join(' '))}`)} />
        </div>
      )}
      {tab === 'traps' && (
        <div className="px-3 lg:px-6">
          <TrapsPanel />
        </div>
      )}
      {tab === 'repertoire' && (
        <div className="px-3 lg:px-6">
          <Panel className="overflow-hidden">
            <button type="button" onClick={() => navigate('/openings/trainer/w')} className="row-link flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-raise">
              <div className="min-w-0 flex-1">
                <div className="font-bold">{t('openings.repertoireWhite')}</div>
                <div className="text-sm text-fg-3">{repertoireDue + openingLeaks} due</div>
              </div>
              <RowChevron />
            </button>
            <button type="button" onClick={() => navigate('/openings/trainer/b')} className="row-link flex w-full items-center gap-3 border-t border-line px-4 py-3.5 text-left hover:bg-raise">
              <div className="min-w-0 flex-1">
                <div className="font-bold">{t('openings.repertoireBlack')}</div>
                <div className="text-sm text-fg-3">{repertoireDue + openingLeaks} due</div>
              </div>
              <RowChevron />
            </button>
          </Panel>
        </div>
      )}
    </div>
  )
}
