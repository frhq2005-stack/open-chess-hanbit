import { Link, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

export interface HubTab {
  to: string
  label: string
  end?: boolean
  icon?: ReactNode
}

function isTabActive(to: string, pathname: string, search: string): boolean {
  const [pathPart, queryPart] = to.split('?')
  const pathMatch = pathname === pathPart || pathname.startsWith(`${pathPart}/`)
  if (!queryPart) return pathMatch && !pathname.includes('?')
  if (!pathMatch) return false
  const want = new URLSearchParams(queryPart)
  const have = new URLSearchParams(search)
  for (const [k, v] of want) if (have.get(k) !== v) return false
  return true
}

export function HubTabs({ tabs, ariaLabel }: { tabs: HubTab[]; ariaLabel: string }) {
  const location = useLocation()
  return (
    <nav aria-label={ariaLabel} className="sticky top-0 z-(--z-sticky) mb-3 min-w-0 overflow-x-auto bg-bg pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex min-w-max gap-1.5 pb-1.5">
        {tabs.map((tab) => {
          const active = isTabActive(tab.to, location.pathname, location.search)
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'border-accent bg-accent text-[var(--on-accent)]'
                  : 'border-line bg-panel text-fg-2 hover:bg-raise hover:text-fg'
              }`}
            >
              {tab.icon && <span className="shrink-0" aria-hidden="true">{tab.icon}</span>}
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
