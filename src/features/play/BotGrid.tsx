import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Shuffle } from '@phosphor-icons/react'
import { PieceIcon } from '../../board/PieceIcon'
import { Segmented } from '../../ui/kit'
import { useSettings } from '../../settings'
import { botName, type Bot } from './bots'
import { BotAvatar } from './BotAvatar'
import { STANDARD_BOTS, STANDARD_GROUPS } from './standardBots'

/** Shared selected look: constant 2px border so picking never shifts the layout, clear accent tint + ring-free border. */
export const pickedClass = (picked: boolean) =>
  picked
    ? 'border-accent bg-accent/15 text-fg'
    : 'border-line bg-panel-2 text-fg hover:bg-raise'

/** The bots by group, each with its portrait and rating: where a game picks its opponent. */
export function BotGrid({ selected, onSelect }: { selected: Bot; onSelect: (bot: Bot) => void }) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  return (
    <div className="grid grid-cols-1 gap-4">
      {STANDARD_GROUPS.map((g) => {
        const bots = STANDARD_BOTS.filter((b) => b.group === g)
        if (bots.length === 0) return null
        const lo = Math.min(...bots.map((b) => b.elo))
        const hi = Math.max(...bots.map((b) => b.elo))
        return (
          <section key={g} className="min-w-0">
            <div className="mb-1.5 flex items-baseline justify-between gap-2 px-0.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-fg-2">{t(`bots.group.${g}`)}</h3>
              <span className="tabular text-[11px] font-semibold text-fg-3">{lo === hi ? lo : `${lo}–${hi}`}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {bots.map((b) => {
                const active = b.id === selected.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelect(b)}
                    className={`relative flex min-h-[98px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1.5 py-2 text-center transition-colors ${pickedClass(active)}`}
                    aria-pressed={active}
                  >
                    {active && (
                      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[var(--on-accent)]" aria-hidden="true">
                        <Check size={11} weight="bold" />
                      </span>
                    )}
                    <BotAvatar bot={b} size={44} />
                    <span className={`w-full truncate text-xs leading-tight ${active ? 'font-bold' : 'font-semibold'}`}>{botName(b, lang)}</span>
                    <span className="tabular text-[11px] font-medium leading-none text-fg-3">{b.elo}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** A bot as a full-width row: portrait, name and a second line. Lists of clones and challenges. */
export function BotRow({
  bot,
  selected,
  onSelect,
  name,
  detail,
  wrapName = false,
  tabularDetail = false,
}: {
  bot: Bot
  selected: Bot
  onSelect: (bot: Bot) => void
  name: ReactNode
  detail: ReactNode
  /** long names (challenges) wrap instead of being cut */
  wrapName?: boolean
  tabularDetail?: boolean
}) {
  const picked = bot.id === selected.id
  return (
    <button
      type="button"
      onClick={() => onSelect(bot)}
      className={`flex w-full items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-colors ${pickedClass(picked)}`}
      aria-pressed={picked}
    >
      <BotAvatar bot={bot} size={40} />
      <span className="min-w-0 flex-1">
        <span className={`block ${wrapName ? '' : 'truncate '}text-sm font-bold leading-tight`}>{name}</span>
        <span className={`${tabularDetail ? 'tabular ' : ''}mt-0.5 block text-xs leading-snug text-fg-2`}>{detail}</span>
      </span>
      {picked && <Check size={20} weight="bold" className="shrink-0 text-accent" aria-hidden="true" />}
    </button>
  )
}

export type ColorChoice = 'w' | 'r' | 'b'

/** A colour option: piece icon and a short visible label, plus the full name for screen readers. */
function ColorOption({ name, short, children }: { name: string; short: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-bold" title={name}>
      <span className="flex shrink-0" aria-hidden="true">{children}</span>
      <span className="truncate">{short}</span>
      <span className="sr-only">{name}</span>
    </span>
  )
}

/**
 * White, random or black, as the kings of the piece set. `fixed` is a side the game imposes
 * (a challenge that always gives the user White): then it is a statement, not a choice.
 */
export function ColorPicker({ value, onChange, fixed }: { value: ColorChoice; onChange: (c: ColorChoice) => void; fixed?: 'w' | 'b' }) {
  const { t } = useTranslation()
  if (fixed)
    return (
      <div className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-panel-2 px-3 text-sm font-bold text-fg-2">
        <PieceIcon piece="k" color={fixed} size={24} />
        {t(fixed === 'w' ? 'play.youPlayWhite' : 'play.youPlayBlack')}
      </div>
    )
  return (
    <Segmented
      label={t('play.color')}
      value={value}
      onChange={onChange}
      options={[
        {
          value: 'w',
          label: (
            <ColorOption name={t('common.white')} short={t('common.white')}>
              <PieceIcon piece="k" color="w" size={20} />
            </ColorOption>
          ),
        },
        {
          value: 'r',
          label: (
            <ColorOption name={t('common.random')} short={t('common.random')}>
              <Shuffle size={17} weight="bold" aria-hidden />
            </ColorOption>
          ),
        },
        {
          value: 'b',
          label: (
            <ColorOption name={t('common.black')} short={t('common.black')}>
              <PieceIcon piece="k" color="b" size={20} />
            </ColorOption>
          ),
        },
      ]}
    />
  )
}
