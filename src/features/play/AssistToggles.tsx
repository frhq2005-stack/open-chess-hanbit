import { useTranslation } from 'react-i18next'
import { useSettings, type AssistSettings } from '../../settings'
import { Toggle } from '../../ui/kit'

const KEYS: (keyof AssistSettings)[] = ['eval', 'threats', 'suggest', 'feedback', 'engine', 'coach']

/**
 * The in-game helps, stored in settings so they carry over between games. A mode that
 * can't give some of them (the variants) leaves those out.
 */
export function AssistToggles({ hide = [] }: { hide?: (keyof AssistSettings)[] }) {
  const { t } = useTranslation()
  const assist = useSettings((s) => s.assist)
  const set = useSettings((s) => s.set)
  return (
    <div className="divide-y divide-line">
      {KEYS.filter((k) => !hide.includes(k)).map((k) => (
        <div key={String(k)}>
          <Toggle
            checked={!!assist[k]}
            onChange={(v) => set({ assist: { ...assist, [k]: v } })}
            label={t(`play.assistOpt.${String(k)}`, String(k))}
            hint={t(`play.assistHint.${String(k)}`, '')}
          />
          {k === 'coach' && assist.coach && (
            <div className="px-1 pb-3 pt-1">
              <label className="flex items-center justify-between gap-3 text-sm text-fg-2">
                <span>{t('play.coachIntensity', 'Coach intensity')}</span>
                <span className="tabular-nums font-semibold text-fg">{assist.coachLevel}</span>
              </label>
              <input
                type="range"
                min={1}
                max={3}
                step={1}
                value={assist.coachLevel}
                onChange={(e) => set({ assist: { ...assist, coachLevel: Number(e.target.value) } })}
                className="mt-2 w-full"
                aria-label={t('play.coachIntensity', 'Coach intensity')}
              />
              <p className="mt-1 text-xs text-fg-3">{t('play.coachIntensityHint', '1 = gentle hints, 3 = more direct guidance.')}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
