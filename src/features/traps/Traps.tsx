import { useTranslation } from 'react-i18next'
import { HubTabs } from '../../ui/HubTabs'
import { PageHeader } from '../../ui/kit'
import { TrapsPanel } from './TrapsPanel'

export default function Traps() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('traps.title')} />
      <div className="grid gap-4 px-4 lg:px-6">
        <HubTabs
          ariaLabel={t('nav.study')}
          tabs={[
            { to: '/lessons', label: t('nav.learn'), end: true },
            { to: '/openings', label: t('nav.openings') },
            { to: '/traps', label: t('traps.title', 'Traps') },
            { to: '/endgames', label: t('endgames.title', 'Endgames') },
            { to: '/curriculum', label: t('curriculum.title', 'Path') },
            { to: '/puzzles', label: t('nav.puzzles', 'Puzzles') },
          ]}
        />
        <TrapsPanel />
      </div>
    </div>
  )
}
