import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CaretDown, CaretRight, MagnifyingGlass, X } from '@phosphor-icons/react'
import { Panel, Segmented } from '../../ui/kit'
import { PieceIcon } from '../../board/PieceIcon'
import { filterTrapGroups, groupTraps, loadTraps, type Trap, type TrapGroup } from './trapsData'

type SideFilter = 'all' | 'w' | 'b'

export function TrapsPanel({ initialQuery = '' }: { initialQuery?: string }) {
  const { t } = useTranslation()
  const [traps, setTraps] = useState<Trap[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [q, setQ] = useState(initialQuery)
  const [side, setSide] = useState<SideFilter>('all')
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({})

  const load = () => {
    setLoadError(false)
    setTraps(null)
    void loadTraps().then(setTraps).catch(() => { setLoadError(true); setTraps([]) })
  }
  useEffect(load, [])

  const groups = useMemo(() => {
    if (!traps) return []
    const filtered = traps.filter((trap) => side === 'all' || trap.side === side)
    return filterTrapGroups(groupTraps(filtered), q)
  }, [traps, q, side])

  const total = groups.reduce((n, g) => n + g.traps.length, 0)
  const searching = q.trim().length > 0
  const isOpen = (key: string, index: number) => openMap[key] ?? (searching || index < 2)
  const allOpen = groups.length > 0 && groups.every((g, i) => isOpen(g.key, i))
  const setAll = (value: boolean) => {
    const next: Record<string, boolean> = {}
    for (const g of groups) next[g.key] = value
    setOpenMap(next)
  }
  const resetFilters = () => {
    setQ('')
    setSide('all')
  }

  return (
    <div className="grid min-w-0 gap-3">
      <Panel className="grid gap-3 p-3">
        <div className="relative">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('traps.search', 'Search traps')}
            className="input w-full !pl-10 !pr-10"
            type="search"
            aria-label={t('traps.search', 'Search traps')}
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
        <Segmented
          label={t('traps.sideFilter', 'Filter by side')}
          value={side}
          onChange={setSide}
          options={[
            { value: 'all', label: t('common.all', 'All') },
            { value: 'w', label: <span className="flex items-center gap-2"><PieceIcon piece="k" color="w" size={18} aria-hidden="true" /><span>{t('common.white')}</span></span> },
            { value: 'b', label: <span className="flex items-center gap-2"><PieceIcon piece="k" color="b" size={18} aria-hidden="true" /><span>{t('common.black')}</span></span> },
          ]}
        />
      </Panel>

      <div className="flex items-center justify-between gap-2 px-1 text-xs text-fg-3">
        <span className="tabular font-semibold">{t('traps.count', { count: total })}</span>
        {groups.length > 1 && (
          <button type="button" className="btn btn-ghost btn-sm -my-1" onClick={() => setAll(!allOpen)}>
            {allOpen ? t('traps.collapseAll', 'Collapse all') : t('traps.expandAll', 'Expand all')}
          </button>
        )}
      </div>

      {!traps ? (
        <Panel className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</Panel>
      ) : loadError ? (
        <Panel className="p-4 text-sm text-fg-2">
          <p>{t('common.error', 'Could not load traps.')}</p>
          <button className="btn mt-3" onClick={load}>{t('common.retry', 'Retry')}</button>
        </Panel>
      ) : groups.length === 0 ? (
        <Panel className="grid justify-items-center gap-3 p-6 text-center text-sm text-fg-3">
          <MagnifyingGlass size={26} className="text-fg-3" aria-hidden="true" />
          <p>{t('common.noResults', 'No results')}</p>
          {(q || side !== 'all') && (
            <button type="button" className="btn btn-sm !min-h-11" onClick={resetFilters}>{t('common.reset', 'Reset filters')}</button>
          )}
        </Panel>
      ) : (
        <div className="grid gap-3">
          {groups.map((group, index) => {
            const open = isOpen(group.key, index)
            return (
              <GroupCard
                key={group.key}
                group={group}
                open={open}
                onToggle={() => setOpenMap((m) => ({ ...m, [group.key]: !open }))}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

function GroupCard({ group, open, onToggle }: { group: TrapGroup; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation()
  return (
    <Panel className="overflow-hidden">
      <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-raise" onClick={onToggle} aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-bold text-fg">{group.opening}</span>
            <span className="font-mono text-xs font-semibold text-fg-3" title={`ECO ${group.eco}`}>ECO {group.eco}</span>
          </div>
          <div className="mt-0.5 text-xs text-fg-3">
            <span className="tabular font-semibold text-fg-2">{group.traps.length}</span>{' '}
            {group.traps.length === 1 ? t('traps.one', 'trap') : t('traps.many', 'traps')}
          </div>
        </div>
        <CaretDown size={18} weight="bold" className={`shrink-0 text-fg-3 transition-transform duration-150 ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
      </button>
      {open && (
        <ul className="divide-y divide-line border-t border-line">
          {group.traps.map((trap) => (
            <li key={trap.id}>
              <Link to={`/traps/${trap.id}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-raise">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-2"
                  title={trap.side === 'w' ? t('common.white') : t('common.black')}
                  aria-hidden="true"
                >
                  <PieceIcon piece="k" color={trap.side} size={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-snug text-fg">{trap.name}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-3">
                    <span className="shrink-0 font-semibold text-fg-2">
                      {trap.side === 'w' ? t('traps.forWhite', 'For White') : t('traps.forBlack', 'For Black')}
                    </span>
                    {trap.eco && trap.eco !== group.eco && <span className="shrink-0 font-mono">· {trap.eco}</span>}
                  </div>
                  {trap.why && <p className="mt-0.5 line-clamp-1 text-xs text-fg-3">{trap.why}</p>}
                </div>
                <CaretRight size={20} className="shrink-0 text-fg-3" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
