import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'

export interface HubTab {
  to: string
  label: string
  end?: boolean
  icon?: ReactNode
}

export function HubTabs({ tabs, ariaLabel }: { tabs: HubTab[]; ariaLabel: string }) {
  return (
    <nav aria-label={ariaLabel} className="sticky top-0 z-(--z-sticky) mb-4 min-w-0 overflow-x-auto bg-bg pt-1">
      <div className="flex min-w-max gap-2 pb-1">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `btn btn-sm !min-h-11 !px-3 text-sm whitespace-nowrap ${isActive ? 'border-accent ring-2 ring-accent' : ''}`
            }
          >
            {tab.icon && <span className="shrink-0 text-current opacity-80" aria-hidden="true">{tab.icon}</span>}
            {tab.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
