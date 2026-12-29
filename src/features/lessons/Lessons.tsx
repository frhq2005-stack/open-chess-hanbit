import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash } from '@phosphor-icons/react'
import { HubTabs } from '../../ui/HubTabs'
import { LinkCard, PageHeader, Panel, toast } from '../../ui/kit'
import { db } from '../../db/db'
import { deleteUserOpeningLesson, listUserOpeningLessons } from './userOpeningLessons'

export default function Lessons() {
  const { t } = useTranslation()
  const lessons = useLiveQuery(() => listUserOpeningLessons(), []) ?? []
  const now = Date.now()
  const openingLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('opening').toArray()
    return rows.filter((row) => !row.deleted && row.due <= now).length
  }, [now]) ?? 0
  const trapLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('trap').toArray()
    return rows.filter((row) => !row.deleted && row.due <= now).length
  }, [now]) ?? 0
  const lessonLeaks = useLiveQuery(async () => {
    const rows = await db.srs.where('kind').equals('lesson').toArray()
    return rows.filter((row) => !row.deleted && row.due <= now).length
  }, [now]) ?? 0

  const removeLesson = async (id: string) => {
    if (!window.confirm(t('lessons.manualLessons.confirmDelete'))) return
    try {
      await deleteUserOpeningLesson(id)
    } catch (error) {
      console.error(error)
      toast(t('common.error'), 'error')
    }
  }

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader
        title={t('lessons.manualLessons.heading')}
        right={<span className="tabular text-ui font-semibold text-fg-3">{openingLeaks + trapLeaks + lessonLeaks > 0 ? `${openingLeaks + trapLeaks + lessonLeaks} due` : lessons.length}</span>}
      />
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
        <p className="mb-4 max-w-[65ch] text-sm text-fg-2">{t('lessons.manualLessons.description')}</p>
        <LinkCard to="/lessons/create" className="mb-5 flex items-center justify-between gap-3 p-4">
          <span>
            <span className="block font-bold">{t('lessons.manualLessons.create')}</span>
            <span className="mt-1 block text-sm text-fg-2">{t('lessons.manualLessons.createHint')}</span>
          </span>
          <Plus className="shrink-0" size={24} weight="bold" />
        </LinkCard>
        {lessons.length ? (
          <Panel className="divide-y divide-line overflow-hidden">
            {lessons.map((lesson) => (
              <div key={lesson.id} className="flex items-center gap-2 px-4 py-3">
                <Link to={`/lessons/mine/${lesson.id}`} className="row-link min-w-0 flex-1">
                  <div className="truncate font-bold">{lesson.title}</div>
                  <div className="truncate text-sm text-fg-3">{lesson.openingName} · {lesson.chapter}</div>
                  <div className="mt-1 text-xs text-fg-3">{lesson.sans.length} {t('lessons.manualLessons.plies')} · {lesson.sans.slice(0, 6).join(' ')}{lesson.sans.length > 6 ? ' …' : ''}</div>
                </Link>
                <Link className="btn btn-ghost btn-sm shrink-0" to={`/lessons/create?id=${encodeURIComponent(lesson.id)}`} aria-label={`${t('lessons.manualLessons.edit')} ${lesson.title}`}>
                  {t('lessons.manualLessons.edit')}
                </Link>
                <button
                  className="btn btn-ghost btn-icon btn-sm shrink-0"
                  onClick={() => void removeLesson(lesson.id)}
                  aria-label={`${t('common.delete')} ${lesson.title}`}
                  title={t('common.delete')}
                >
                  <Trash size={18} />
                </button>
              </div>
            ))}
          </Panel>
        ) : (
          <Panel className="p-4 text-sm text-fg-2">{t('lessons.manualLessons.empty')}</Panel>
        )}
      </div>
    </div>
  )
}
