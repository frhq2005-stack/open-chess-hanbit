import { NavLink } from 'react-router-dom'

export interface HubTab {
  to: string
  label: string
  end?: boolean
}

export function HubTabs({ tabs, ariaLabel }: { tabs: HubTab[]; ariaLabel: string }) {
  return (
    <nav aria-label={ariaLabel} className="mb-4 min-w-0 overflow-x-auto">
      <div className="flex min-w-max gap-2 pb-1">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `btn btn-sm !min-h-9 !px-3 text-sm ${isActive ? 'btn-primary' : ''}`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
