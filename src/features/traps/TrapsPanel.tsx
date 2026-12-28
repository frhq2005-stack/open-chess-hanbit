import { useEffect, useMemo, useState } from 'react'
import type { TFunction } from 'i18next'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { Panel } from '../../ui/kit'
import { filterTrapGroups, groupTraps, loadTraps, type Trap, type TrapGroup } from './trapsData'
import { StudyTags, TaxonomySelector, type IntentRating } from '../catalog/StudyTaxonomy'

type SideFilter = 'all' | 'w' | 'b'

function sideLabel(side: Trap['side'], t: (k: string) => string) {
  return side === 'w' ? t('common.white') : t('common.black')
}

export function TrapsPanel({ initialQuery = '' }: { initialQuery?: string }) {
  const { t } = useTranslation()
  const [traps, setTraps] = useState<Trap[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [q, setQ] = useState(initialQuery)
  const [side, setSide] = useState<SideFilter>('all')
  const [intent, setIntent] = useState<'all' | IntentRating>('all')

  const load = () => {
    setLoadError(false)
    setTraps(null)
    void loadTraps().then(setTraps).catch(() => { setLoadError(true); setTraps([]) })
  }
  useEffect(load, [])

  const groups = useMemo(() => {
    if (!traps) return []
    const filtered = traps.filter((trap) =>
      (side === 'all' || trap.side === side)
      && (intent === 'all' || (trap.riskScore ?? 4) === intent),
    )
    return filterTrapGroups(groupTraps(filtered), q)
  }, [traps, q, side, intent])

  const total = groups.reduce((n, g) => n + g.traps.length, 0)

  return (
    <div className="grid gap-3">
      <p className="text-sm text-fg-2">{t('traps.intro')}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('traps.search')} className="field w-full" type="search" />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'w', 'b'] as const).map((s) => (
            <button key={s} className={`btn btn-sm ${side === s ? 'btn-primary' : ''}`} onClick={() => setSide(s)}>
              {s === 'all' ? t('common.all', 'All') : sideLabel(s, t)}
            </button>
          ))}
        </div>
      </div>
      <TaxonomySelector
        label="Intent"
        value={intent}
        onChange={setIntent}
        options={[
          { value: 'all', label: 'Any intent' },
          { value: 1, label: '1 · Safe' },
          { value: 2, label: '2' },
          { value: 3, label: '3 · Balanced' },
          { value: 4, label: '4' },
          { value: 5, label: '5 · Aggressive' },
        ]}
      />
      <div className="text-xs text-fg-3">{t('traps.count', { count: total })}</div>
      {!traps ? (
        <Panel className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</Panel>
      ) : loadError ? (
        <Panel className="p-4 text-sm text-fg-2">
          <p>{t('common.error', 'Could not load traps.')}</p>
          <button className="btn mt-3" onClick={load}>{t('common.retry', 'Retry')}</button>
        </Panel>
      ) : groups.length === 0 ? (
        <Panel className="p-6 text-center text-sm text-fg-3">
          <MagnifyingGlass size={24} className="mx-auto mb-2 text-fg-4" />
          {t('common.noResults', 'No results')}
        </Panel>
      ) : (
        <div className="grid gap-3">
          {groups.map((group) => <GroupCard key={group.key} group={group} t={t} />)}
        </div>
      )}
    </div>
  )
}

function GroupCard({ group, t }: { group: TrapGroup; t: TFunction }) {
  const [open, setOpen] = useState(false)
  const white = group.traps.filter((tr) => tr.side === 'w').length
  const black = group.traps.filter((tr) => tr.side === 'b').length
  return (
    <Panel className="overflow-hidden">
      <button className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-raise" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">{group.opening}</span>
            <span className="font-mono text-[10px] text-fg-4" title={`ECO ${group.eco}`}>ECO {group.eco}</span>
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
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{trap.name}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1.5 text-xs text-fg-3">
                    <span className="rounded-full border border-line px-2 py-0.5 font-semibold">{t('traps.defendAs', 'Defend as')} {sideLabel(trap.side, t)}</span>
                    <span className="rounded-full border border-line px-1.5 py-0.5">{['','Safe','Balanced','Positional','Sharp','Aggressive'][trap.riskScore ?? 4] ?? 'Sharp'}</span>
                  </div>
                  <StudyTags domain="trap" role={trap.side === 'w' ? 'defend-white' : 'defend-black'} intent={(trap.riskScore ?? 4) as IntentRating} skill={(trap.riskScore ?? 4) >= 4 ? 'sharp' : 'club'} state="new" />
                  <p className="mt-1 truncate text-xs text-fg-3">{trap.why}</p>
                </div>
                <Link to={`/traps/${trap.id}`} className="btn btn-sm shrink-0 border-danger/50 text-danger">
                  {t('traps.refute', 'Refute')}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
