import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { PageHeader } from '../../ui/kit'
import { TrapsPanel } from './TrapsPanel'

export default function Traps() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('traps.title')} back="/curriculum" sub={t('traps.intro', 'Learn common traps so you can spot them and avoid them.')} />
      <div className="px-4 lg:px-6">
        <HubTabs
          ariaLabel={t('lessons.title', 'Lessons')}
          tabs={[
            { to: '/curriculum', label: t('curriculum.title', 'Learn path') },
            { to: '/lessons', label: t('lessons.title', 'Lessons') },
            { to: '/openings', label: t('nav.openings') },
            { to: '/openings?tab=traps', label: t('traps.title', 'Traps'), end: true },
            { to: '/endgames', label: t('endgames.title', 'Endgames') },
          ]}
        />
      </div>
      <div className="px-4 lg:px-6">
        <TrapsPanel />
      </div>
    </div>
  )
}
