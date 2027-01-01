import { useMemo, type ReactNode } from 'react'
import { Panel } from '../../ui/kit'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { BotAvatar } from './BotAvatar'
import { botLine } from './botChat'

/**
 * The screen before a game, shared by Play and the variants: on wide screens the start position under
 * the chosen bot's greeting, and a panel with that bot, the list to pick from and the start controls.
 * On phones the page scrolls naturally so the start controls are never squeezed off or clipped.
 */
export function SetupLayout({
  header,
  notices,
  bot,
  preview,
  tagline,
  about,
  extra,
  tabs,
  list,
  footer,
  children,
}: {
  header: ReactNode
  /** banners between the header and the setup */
  notices?: ReactNode
  bot: Bot
  /** the start position, shown on wide screens only */
  preview: ReactNode
  /** a short secondary line under the bot's name */
  tagline?: ReactNode
  /** the text under the name, cut to two lines on phones; left out when the list already shows it */
  about?: ReactNode
  /** a line below that text */
  extra?: ReactNode
  /** a switch above the list */
  tabs?: ReactNode
  list: ReactNode
  footer: ReactNode
  /** sheets and other overlays */
  children?: ReactNode
}) {
  const lang = useSettings((s) => s.lang)
  const greeting = useMemo(() => botLine(bot, 'greet', lang), [bot, lang])
  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col lg:h-full">
      {header}
      {notices}
      <div className="grid flex-1 gap-4 px-4 pb-4 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[minmax(0,1fr)] lg:gap-5 lg:px-6 lg:pb-6">
        <div className="hidden lg:block lg:min-h-0 lg:overflow-hidden">
          <div className="mx-auto max-w-[min(100%,calc(100dvh-230px))]">
            <div className="mb-2 flex h-12 items-center gap-2.5">
              <BotAvatar bot={bot} size={40} />
              <div className="relative min-w-0 flex-1">
                <span className="font-bold">
                  {botName(bot, lang)} <span className="tabular font-normal text-fg-3">{bot.elo}</span>
                </span>
                <div key={bot.id} className="speech">
                  <span>{greeting}</span>
                </div>
              </div>
            </div>
            {preview}
          </div>
        </div>

        <Panel className="flex min-w-0 flex-col overflow-hidden lg:min-h-0">
          <div className="flex shrink-0 items-start gap-3 border-b border-line p-3 lg:items-center lg:p-4">
            <BotAvatar bot={bot} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-base font-extrabold leading-tight lg:text-xl">
                {botName(bot, lang)} <span className="tabular font-semibold text-fg-3">{bot.elo}</span>
              </div>
              {tagline && <div className="mt-0.5 text-xs text-fg-2">{tagline}</div>}
              {about && <p className="mt-1 line-clamp-2 text-sm leading-snug text-fg-2 lg:line-clamp-3">{about}</p>}
              {extra}
            </div>
          </div>

          {tabs && <div className="shrink-0 border-b border-line p-2.5 lg:p-3">{tabs}</div>}
          {/* phones scroll the page itself; wide screens scroll inside the panel so Play stays pinned */}
          <div className="p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">{list}</div>

          <div className="shrink-0 space-y-2.5 border-t border-line bg-panel p-3 lg:p-4">{footer}</div>
        </Panel>
      </div>
      {children}
    </div>
  )
}
