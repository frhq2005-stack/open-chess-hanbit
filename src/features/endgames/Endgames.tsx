import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { PageHeader, Panel } from '../../ui/kit'
import { useSettings } from '../../settings'
import { localize } from '../../i18n/content'
import { ENDGAMES, ENDGAME_CATEGORY, ENDGAME_CATEGORY_ORDER, type EndgameCategory } from './endgamesData'
import { StudyTags } from '../catalog/StudyTaxonomy'

const CAT_LABEL: Record<EndgameCategory, string> = {
  'fundamental-checkmates': 'Fundamental checkmates',
  'pawn-endgames': 'Pawn endgames',
  'rook-endgames': 'Rook endgames',
  'queen-endgames': 'Queen endgames',
  'minor-piece-endgames': 'Minor-piece endgames',
  'mixed-material-endgames': 'Mixed-material endgames',
  'defensive-techniques': 'Defensive techniques',
}

export default function Endgames() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [open, setOpen] = useState<Set<string>>(() => new Set(['fundamental-checkmates']))
  const groups = useMemo(() => {
    const map = new Map<EndgameCategory, typeof ENDGAMES>()
    for (const c of ENDGAME_CATEGORY_ORDER) map.set(c, [])
    for (const l of ENDGAMES) {
      const c = ENDGAME_CATEGORY[l.id] ?? 'mixed-material-endgames'
      map.get(c)!.push(l)
    }
    return ENDGAME_CATEGORY_ORDER.map((c) => ({ id: c, label: CAT_LABEL[c], items: map.get(c) ?? [] })).filter((g) => g.items.length > 0)
  }, [])

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('endgames.title')} back="/lessons" />
      <div className="grid gap-3 px-4 lg:px-6">
        <HubTabs
          ariaLabel={t('nav.study')}
          tabs={[
            { to: '/lessons', label: t('nav.learn'), end: true },
            { to: '/openings', label: t('nav.openings') },
            { to: '/openings?tab=traps', label: t('traps.title', 'Traps') },
            { to: '/endgames', label: t('endgames.title', 'Endgames') },
            { to: '/curriculum', label: t('curriculum.title', 'Path') },
            { to: '/puzzles', label: t('nav.puzzles', 'Puzzles') },
          ]}
        />
        <p className="text-sm text-fg-2">{t('endgames.intro')}</p>
        {groups.map((g) => {
          const isOpen = open.has(g.id)
          return (
            <Panel key={g.id} className="overflow-hidden">
              <button type="button" className="flex w-full items-center justify-between gap-3 p-4 text-left" onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n })} aria-expanded={isOpen}>
                <div>
                  <div className="font-bold">{g.label}</div>
                  <div className="text-xs text-fg-3">{g.items.length} {t('endgames.techniques', 'techniques')}</div>
                </div>
                <span className="text-fg-3" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
              </button>
              {isOpen && (
                <div className="grid gap-2 border-t border-line p-3">
                  {g.items.map((lesson) => (
                    <div key={lesson.id} className="rounded-xl border border-line/70 bg-bg/30 p-3">
                      <div className="min-w-0">
                        <div className="font-semibold">{localize(lesson.title, lang, `endgames.${lesson.id}.title`)}</div>
                        <p className="mt-0.5 text-sm text-fg-2">{localize(lesson.intro, lang, `endgames.${lesson.id}.intro`)}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StudyTags className="mt-0" domain="endgame" side="universal" skill="club" state="new" />
                          <span className="text-xs font-semibold text-fg-3">{t(`endgames.goal.${lesson.goal}`)}</span>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Link className="btn btn-sm !min-h-11" to={`/endgames/${lesson.id}`}>{t('endgames.lesson')}</Link>
                        {lesson.levels.map((level) => (
                          <Link key={level.id} className="btn btn-sm !min-h-11" to={`/endgames/${lesson.id}?level=${level.n}`} title={localize(level.name, lang, `endgames.${lesson.id}.${level.id}`)}>
                            {t('endgames.level', { n: level.n })}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
