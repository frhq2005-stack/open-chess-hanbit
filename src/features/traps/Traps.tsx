import { useEffect, useMemo, useState } from 'react'
import type { TFunction } from 'i18next'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { PageHeader, Panel } from '../../ui/kit'
import { filterTrapGroups, groupTraps, loadTraps, type Trap, type TrapGroup } from './trapsData'

type SideFilter = 'all' | 'w' | 'b'

function sideLabel(side: Trap['side'], t: (k: string) => string) {
  return side === 'w' ? t('common.white') : t('common.black')
}

function levelLabel(level: string) {
  if (level === 'all') return 'All levels'
  return level
}

export default function Traps() {
  const { t } = useTranslation()
  const [traps, setTraps] = useState<Trap[] | null>(null)
  const [q, setQ] = useState('')
  const [side, setSide] = useState<SideFilter>('all')

  useEffect(() => { loadTraps().then(setTraps).catch(() => setTraps([])) }, [])

  const groups = useMemo(() => {
    if (!traps) return []
    const filtered = side === 'all' ? traps : traps.filter((tr) => tr.side === side)
    return filterTrapGroups(groupTraps(filtered), q)
  }, [traps, q, side])

  const total = groups.reduce((n, g) => n + g.traps.length, 0)

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('traps.title')} />
      <div className="grid gap-4 px-4 lg:px-6">
        <HubTabs
          ariaLabel={t('nav.study')}
          tabs={[
            { to: '/lessons', label: t('nav.learn'), end: true },
            { to: '/openings', label: t('nav.openings') },
            { to: '/traps', label: t('traps.title', 'Traps') },
            { to: '/endgames', label: t('endgames.title', 'Endgames') },
            { to: '/curriculum', label: t('curriculum.title', 'Path') },
            { to: '/puzzles', label: t('nav.puzzles', 'Puzzles') },
          ]}
        />
        <p className="text-sm text-fg-2">{t('traps.intro')}</p>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('traps.search')}
              className="field w-full"
              type="search"
            />
          </div>
          <div className="flex gap-1.5">
            {(['all', 'w', 'b'] as const).map((s) => (
              <button
                key={s}
                className={`btn btn-sm ${side === s ? 'btn-primary' : ''}`}
                onClick={() => setSide(s)}
              >
                {s === 'all' ? t('common.all', 'All') : sideLabel(s, t)}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-fg-3">{t('traps.count', { count: total })}</div>

        {!traps ? (
          <Panel className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</Panel>
        ) : groups.length === 0 ? (
          <Panel className="p-6 text-center text-sm text-fg-3">
            <MagnifyingGlass size={24} className="mx-auto mb-2 text-fg-4" />
            {t('common.noResults', 'No results')}
          </Panel>
        ) : (
          <div className="grid gap-3">
            {groups.map((group) => (
              <GroupCard key={group.key} group={group} t={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function GroupCard({ group, t }: { group: TrapGroup; t: TFunction }) {
  const [open, setOpen] = useState(false)
  const white = group.traps.filter((tr) => tr.side === 'w').length
  const black = group.traps.filter((tr) => tr.side === 'b').length
  return (
    <Panel className="overflow-hidden">
      <button
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-raise"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-fg-3">{group.eco}</span>
            <span className="font-bold">{group.opening}</span>
          </div>
          <div className="mt-0.5 text-xs text-fg-3">
            {group.traps.length} {group.traps.length === 1 ? 'trap' : 'traps'}
            {white > 0 && <> · {white} {t('common.white')}</>}
            {black > 0 && <> · {black} {t('common.black')}</>}
          </div>
        </div>
        <span className="text-fg-3">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className="divide-y divide-line border-t border-line">
          {group.traps.map((trap) => (
            <li key={trap.id}>
              <Link to={`/traps/${trap.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-raise">
                <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${trap.side === 'w' ? 'bg-raise-2 text-fg' : 'bg-fg text-bg'}`}>
                  {trap.side === 'w' ? 'W' : 'B'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{trap.name}</span>
                  <span className="block truncate text-xs text-fg-3">
                    {levelLabel(trap.level)} · {trap.result}
                    {trap.materialDelta ? ` · ${trap.materialDelta}` : ''}
                  </span>
                </span>
                <span className="text-xs text-fg-3">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
