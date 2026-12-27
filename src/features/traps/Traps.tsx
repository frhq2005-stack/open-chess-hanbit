import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader, Panel } from '../../ui/kit'
import { filterTrapGroups, groupTraps, loadTraps, type TrapGroup } from './trapsData'

export default function Traps() {
  const { t } = useTranslation()
  const [groups, setGroups] = useState<TrapGroup[]>([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let on = true
    loadTraps()
      .then((traps) => { if (on) setGroups(groupTraps(traps)) })
      .catch((e: unknown) => { if (on) setError(e instanceof Error ? e.message : String(e)) })
    return () => { on = false }
  }, [])

  const filtered = useMemo(() => filterTrapGroups(groups, query), [groups, query])
  const total = groups.reduce((n, g) => n + g.traps.length, 0)

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('traps.title')} />
      <div className="grid gap-3 px-4 lg:px-6">
        <p className="text-sm text-fg-2">{t('traps.intro')}</p>
        <input
          className="input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('traps.search')}
          aria-label={t('traps.search')}
        />
        <div className="text-xs text-fg-3">{t('traps.count', { count: total })}</div>
        {error && <Panel className="p-4 text-sm text-fg-2">{error}</Panel>}
        {filtered.map((group) => (
          <Panel key={group.key} className="p-4">
            <div className="font-bold">{group.opening} <span className="text-fg-3">{group.eco}</span></div>
            <ul className="mt-2 divide-y divide-line">
              {group.traps.map((trap) => (
                <li key={trap.id} className="py-2">
                  <Link to={`/traps/${trap.id}`} className="block">
                    <div className="text-sm font-semibold text-accent underline underline-offset-2">{trap.name}</div>
                    <div className="mt-0.5 text-xs text-fg-3">{trap.side === 'w' ? t('common.white') : t('common.black')} · {trap.level}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  )
}
