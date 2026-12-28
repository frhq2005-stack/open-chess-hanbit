import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { PageHeader, Panel } from '../../ui/kit'
import { useSettings } from '../../settings'
import { localize } from '../../i18n/content'
import { ENDGAMES } from './endgamesData'
import { StudyTags } from '../catalog/StudyTaxonomy'

/** The endgame catalogue: every technique with its guided lesson and its practice levels. */
export default function Endgames() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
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
        {ENDGAMES.map((lesson) => (
          <Panel key={lesson.id} className="p-4">
            <div className="min-w-0">
              <div className="font-bold">{localize(lesson.title, lang, `endgames.${lesson.id}.title`)}</div>
              <p className="mt-0.5 text-sm text-fg-2">{localize(lesson.intro, lang, `endgames.${lesson.id}.intro`)}</p>
              <StudyTags className="mt-2" domain="endgame" side="universal" skill="club" state="new" />
              <div className="mt-1 text-xs font-semibold text-fg-3">{t(`endgames.goal.${lesson.goal}`)}</div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Link className="btn btn-sm" to={`/endgames/${lesson.id}`}>
                {t('endgames.lesson')}
              </Link>
              {lesson.levels.map((level) => (
                <Link
                  key={level.id}
                  className="btn btn-sm"
                  to={`/endgames/${lesson.id}?level=${level.n}`}
                  title={localize(level.name, lang, `endgames.${lesson.id}.${level.id}`)}
                >
                  {t('endgames.level', { n: level.n })}
                </Link>
              ))}
            </div>
          </Panel>
        ))}
      </div>
    </div>
  )
}
