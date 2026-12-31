import type { ReactNode } from 'react'

export type StudyDomain = 'opening' | 'trap' | 'lesson' | 'endgame' | 'middlegame' | 'tactic' | 'review'
export type StudySide = 'white' | 'black' | 'universal'
export type StudyRole = 'defend-white' | 'defend-black'
export type SkillBand = 'foundation' | 'club' | 'sharp'
export type StudyState = 'due' | 'in-progress' | 'mastered' | 'new'
export type IntentRating = 1 | 2 | 3 | 4 | 5

export interface StudyTaxonomy {
  domain: StudyDomain
  side?: StudySide
  role?: StudyRole
  intent?: IntentRating
  skill?: SkillBand
  state?: StudyState
}

const tagText: Record<StudyDomain | StudySide | StudyRole | SkillBand | StudyState, string> = {
  opening: 'Opening',
  trap: 'Trap',
  lesson: 'Lesson',
  endgame: 'Endgame',
  middlegame: 'Middlegame',
  tactic: 'Tactic',
  review: 'Review',
  white: 'White',
  black: 'Black',
  universal: 'Any side',
  'defend-white': 'Defend as White',
  'defend-black': 'Defend as Black',
  foundation: 'Foundation',
  club: 'Club',
  sharp: 'Sharp',
  due: 'Due',
  'in-progress': 'In progress',
  mastered: 'Mastered',
  new: 'New',
}

function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'gold' | 'warn' | 'success' }) {
  const toneClass = tone === 'gold'
    ? 'border-accent-mark/50 bg-accent-mark/10 text-accent-mark'
    : tone === 'warn'
      ? 'border-[var(--warn)]/50 bg-[var(--warn)]/10 text-[var(--warn)]'
      : tone === 'success'
        ? 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]'
        : 'border-line bg-panel-2 text-fg-2'
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${toneClass}`}>{children}</span>
}

/** Shared compact rendering for domain, side, intent, skill, and spaced-repetition state. */
export function StudyTags({ domain, side, role, intent, skill, state, className = '' }: StudyTaxonomy & { className?: string }) {
  return (
    <div className={`flex min-w-0 flex-wrap items-center gap-1.5 ${className}`}>
      <Tag>{tagText[domain]}</Tag>
      {side && <Tag>{tagText[side]}</Tag>}
      {role && <Tag>{tagText[role]}</Tag>}
      {intent && <Tag tone={intent >= 4 ? 'warn' : intent <= 2 ? 'success' : 'neutral'}>{intent}/5 intent</Tag>}
      {skill && <Tag>{tagText[skill]}</Tag>}
      {state && <Tag tone={state === 'due' ? 'warn' : state === 'mastered' ? 'success' : state === 'in-progress' ? 'gold' : 'neutral'}>{tagText[state]}</Tag>}
    </div>
  )
}

export interface TaxonomyOption<T extends string | number> {
  value: T
  label: string
}

/** A shared, keyboard-accessible, horizontally scrollable filter pill row. */
export function TaxonomySelector<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly TaxonomyOption<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div className="min-w-0">
      <span className="sr-only">{label}</span>
      <div role="group" aria-label={label} className="flex min-w-0 gap-2 overflow-x-auto pb-1">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`btn btn-sm !min-h-11 shrink-0 !rounded-full !px-3 whitespace-nowrap ${value === option.value ? 'border-accent ring-2 ring-accent' : ''}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
