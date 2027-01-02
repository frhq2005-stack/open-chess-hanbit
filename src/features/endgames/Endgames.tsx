import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { CaretDown, CheckCircle } from '@phosphor-icons/react'
import { HubTabs } from '../../ui/HubTabs'
import { PageHeader, Panel } from '../../ui/kit'
import { useSettings } from '../../settings'
import { localize } from '../../i18n/content'
import { db } from '../../db/db'
import { ENDGAMES, ENDGAME_CATEGORY, ENDGAME_CATEGORY_ORDER, type EndgameCategory } from './endgamesData'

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
  const [open, setOpen] = useState<Set<string>>(() => new Set(ENDGAME_CATEGORY_ORDER))
  const progress = useLiveQuery(() => db.lessonProgress.filter((p) => !p.deleted).toArray(), []) ?? []
  const byLessonId = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress])

  const groups = useMemo(() => {
    const map = new Map<EndgameCategory, typeof ENDGAMES>()
    for (const c of ENDGAME_CATEGORY_ORDER) map.set(c, [])
    for (const l of ENDGAMES) {
      const c = ENDGAME_CATEGORY[l.id] ?? 'mixed-material-endgames'
      map.get(c)!.push(l)
    }
    return ENDGAME_CATEGORY_ORDER.map((c) => ({ id: c, label: t(`endgames.cat.${c}`, CAT_LABEL[c]), items: map.get(c) ?? [] })).filter((g) => g.items.length > 0)
  }, [t])

  const allOpen = groups.length > 0 && groups.every((g) => open.has(g.id))
  const toggleAll = () => setOpen(allOpen ? new Set() : new Set(groups.map((g) => g.id)))

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('endgames.title')} back="/curriculum" sub={t('endgames.intro')} />
      <div className="px-4 lg:px-6">
        <HubTabs
          ariaLabel={t('lessons.title', 'Lessons')}
          tabs={[
            { to: '/curriculum', label: t('curriculum.title', 'Learn path') },
            { to: '/lessons', label: t('lessons.title', 'Lessons') },
            { to: '/endgames', label: t('endgames.title', 'Endgames'), end: true },
          ]}
        />
      </div>
      <div className="grid gap-3 px-4 lg:px-6">
        <div className="flex items-center justify-between gap-2 px-1 text-xs text-fg-3">
          <span className="tabular font-semibold">{ENDGAMES.length} {t('endgames.techniques', 'techniques')}</span>
          <button type="button" className="btn btn-ghost btn-sm -my-1" onClick={toggleAll}>
            {allOpen ? t('traps.collapseAll', 'Collapse all') : t('traps.expandAll', 'Expand all')}
          </button>
        </div>

        {groups.map((g) => {
          const isOpen = open.has(g.id)
          const groupDone = g.items.filter((l) => byLessonId.get(l.id)?.completed).length
          return (
            <Panel key={g.id} className="overflow-hidden">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-raise"
                onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n })}
                aria-expanded={isOpen}
              >
                <div className="min-w-0">
                  <div className="font-bold text-fg">{g.label}</div>
                  <div className="mt-0.5 text-xs text-fg-3 tabular">
                    {groupDone > 0 ? `${groupDone} / ${g.items.length}` : `${g.items.length}`} {t('endgames.techniques', 'techniques').toLowerCase()}
                  </div>
                </div>
                <CaretDown size={18} weight="bold" className={`shrink-0 text-fg-3 transition-transform duration-150 ${isOpen ? '' : '-rotate-90'}`} aria-hidden="true" />
              </button>
              {isOpen && (
                <ul className="divide-y divide-line border-t border-line">
                  {g.items.map((lesson) => {
                    const baseRow = byLessonId.get(lesson.id)
                    const done = !!baseRow?.completed
                    const started = !done && (baseRow?.stepsDone ?? 0) > 0
                    const ctaLabel = done ? t('lessons.review', 'Replay') : started ? t('lessons.continue', 'Continue') : t('endgames.lesson')
                    return (
                      <li key={lesson.id} className="p-3.5">
                        <Link to={`/endgames/${lesson.id}`} className="group flex items-start gap-2.5 rounded-lg">
                          {done ? (
                            <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-accent-mark" aria-hidden="true" />
                          ) : (
                            <span className="mt-0.5 h-[22px] w-[22px] shrink-0 rounded-full border-2 border-line-strong/50" aria-hidden="true" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-bold leading-snug text-fg">{localize(lesson.title, lang, `endgames.${lesson.id}.title`)}</div>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-fg-2">{localize(lesson.intro, lang, `endgames.${lesson.id}.intro`)}</p>
                            <p className="mt-1 text-[11px] font-semibold text-fg-3">
                              {t(`endgames.goal.${lesson.goal}`)}
                              {baseRow && !done && lesson.lesson.length > 0 && <> · <span className="tabular">{Math.min(baseRow.stepsDone, lesson.lesson.length)}/{lesson.lesson.length}</span></>}
                            </p>
                          </div>
                        </Link>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <Link className={`btn btn-sm !min-h-10 px-3.5 text-xs ${done ? '' : 'btn-primary'}`} to={`/endgames/${lesson.id}`}>
                            {ctaLabel}
                          </Link>
                          {lesson.levels.map((level) => {
                            const levelDone = !!byLessonId.get(`${lesson.id}:level${level.n}`)?.completed
                            return (
                              <Link
                                key={level.id}
                                className={`inline-flex min-h-10 items-center gap-1 rounded-lg border-2 px-2.5 text-xs font-bold transition-colors ${
                                  levelDone ? 'border-accent/50 bg-accent/10 text-fg' : 'border-line bg-panel-2 text-fg-2 hover:bg-raise hover:text-fg'
                                }`}
                                to={`/endgames/${lesson.id}?level=${level.n}`}
                                title={localize(level.name, lang, '')}
                              >
                                {levelDone && <CheckCircle size={13} weight="fill" className="text-accent-mark" aria-hidden="true" />}
                                {t('endgames.level', { n: level.n })}
                              </Link>
                            )
                          })}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
