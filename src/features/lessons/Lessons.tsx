import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle } from '@phosphor-icons/react'
import { LinkCard, PageHeader, Panel, RowChevron, SectionTitle } from '../../ui/kit'
import { CATEGORIES, LESSONS } from './lessonData'
import { db } from '../../db/db'
import { useSettings } from '../../settings'
import { localize } from '../../i18n/content'
import { StudyTags } from '../catalog/StudyTaxonomy'

export default function Lessons() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const progress = useLiveQuery(() => db.lessonProgress.filter((p) => !p.deleted).toArray(), [])
  const done = new Set(progress?.filter((p) => p.completed).map((p) => p.lessonId))
  const total = LESSONS.length
  const completed = LESSONS.filter((l) => done.has(l.id)).length
  const next = LESSONS.find((l) => !done.has(l.id))
  const now = Date.now()
  const openingLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('opening').toArray()
    return rows.filter((r) => !r.deleted && r.due <= now).length
  }, [now]) ?? 0
  const trapLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('trap').toArray()
    return rows.filter((r) => !r.deleted && r.due <= now).length
  }, [now]) ?? 0

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader title={t('nav.study')} right={<span className="tabular text-ui font-semibold text-fg-3">{openingLeaks + trapLeaks > 0 ? `${openingLeaks + trapLeaks} due` : `${completed}/${total}`}</span>} />
      <div className="px-4 lg:px-6">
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
        {next && (
          <div className="mb-5">
            <LinkCard to={`/lessons/${next.id}`} className="block overflow-hidden p-4">
              <div className="text-sm font-bold text-fg-3">{t(`lessons.category.${next.category}`)}</div>
              <div className="mt-1 text-xl font-extrabold">{localize(next.title, lang, `lessons.${next.id}.title`)}</div>
              <p className="mt-2 max-w-[60ch] text-fg-2">{localize(next.intro, lang, `lessons.${next.id}.intro`)}</p>
              <span className="btn btn-primary mt-4">{completed ? t('lessons.continue') : t('lessons.start')}</span>
            </LinkCard>
          </div>
        )}
        {CATEGORIES.map((cat) => (
          <section key={cat} className="mb-5">
            <SectionTitle className="mb-2">{t(`lessons.category.${cat}`)}</SectionTitle>
            <Panel className="divide-y divide-line overflow-hidden">
              {LESSONS.filter((l) => l.category === cat).map((l) => (
                <Link key={l.id} to={`/lessons/${l.id}`} className="row-link flex items-center gap-3 px-4 py-3.5 hover:bg-raise">
                  {done.has(l.id) ? (
                    <CheckCircle size={24} weight="fill" className="shrink-0 text-accent-mark" role="img" aria-label={t('lessons.completed')} />
                  ) : (
                    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-raise-2" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold">{localize(l.title, lang, `lessons.${l.id}.title`)}</div>
                    <div className="truncate text-sm text-fg-3">{localize(l.intro, lang, `lessons.${l.id}.intro`)}</div>
                    <StudyTags className="mt-1" domain="lesson" state={done.has(l.id) ? 'mastered' : next?.id === l.id ? 'in-progress' : 'new'} skill={CATEGORIES.indexOf(cat) === 0 ? 'foundation' : CATEGORIES.indexOf(cat) > 2 ? 'sharp' : 'club'} />
                  </div>
                  <span className="tabular text-xs text-fg-3">{l.steps.length}</span>
                  <RowChevron />
                </Link>
              ))}
            </Panel>
          </section>
        ))}
      </div>
    </div>
  )
}
