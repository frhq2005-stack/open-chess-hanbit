import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen, CheckCircle, PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { HubTabs } from '../../ui/HubTabs'
import { PageHeader, Panel, RowChevron, toast } from '../../ui/kit'
import { db } from '../../db/db'
import { useSettings } from '../../settings'
import { localize } from '../../i18n/content'
import { LESSONS, type Lesson } from './lessonData'
import { deleteUserOpeningLesson, listUserOpeningLessons } from './userOpeningLessons'
import { listManualOpenings } from '../openings/manualOpenings'

const CATEGORY_ORDER: Lesson['category'][] = ['basics', 'checkmates', 'tactics', 'endgames']
const CATEGORY_FALLBACK: Record<Lesson['category'], string> = {
  basics: 'Basics',
  checkmates: 'Checkmates',
  tactics: 'Tactics',
  endgames: 'Endgames',
}

export default function Lessons() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const userLessons = useLiveQuery(() => listUserOpeningLessons(), []) ?? []
  const manualOpenings = useLiveQuery(() => listManualOpenings(), []) ?? []
  const progress = useLiveQuery(() => db.lessonProgress.filter((p) => !p.deleted).toArray(), []) ?? []
  const progressByLesson = new Map(progress.map((p) => [p.lessonId, p]))

  const removeLesson = async (id: string) => {
    if (!window.confirm(t('lessons.manualLessons.confirmDelete'))) return
    try {
      await deleteUserOpeningLesson(id)
    } catch (error) {
      console.error(error)
      toast(t('common.error'), 'error')
    }
  }

  const groups = CATEGORY_ORDER.map((cat) => ({
    cat,
    label: t(`lessons.category.${cat}`, CATEGORY_FALLBACK[cat]),
    items: LESSONS.filter((l) => l.category === cat),
  })).filter((g) => g.items.length > 0)

  const doneCount = LESSONS.filter((l) => progressByLesson.get(l.id)?.completed).length
  const hasMine = manualOpenings.length > 0 || userLessons.length > 0

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('lessons.title', 'Lessons')} sub={t('lessons.intro', 'Short guided lessons on the board. Learn the idea, then practise it against the engine.')} />
      <div className="px-4 lg:px-6">
        <HubTabs
          ariaLabel={t('lessons.title', 'Lessons')}
          tabs={[
            { to: '/curriculum', label: t('curriculum.title', 'Learn path') },
            { to: '/lessons', label: t('lessons.title', 'Lessons'), end: true },
            { to: '/endgames', label: t('endgames.title', 'Endgames') },
          ]}
        />

        <section className="mb-6 grid gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-base font-bold text-fg">{t('lessons.builtIn', 'Guided lessons')}</h2>
            <span className="tabular text-xs font-semibold text-fg-3">{doneCount}/{LESSONS.length}</span>
          </div>
          {groups.map((g) => (
            <Panel key={g.cat} className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line bg-panel-2/60 px-4 py-2.5">
                <h2 className="text-sm font-bold text-fg">{g.label}</h2>
                <span className="tabular text-xs font-semibold text-fg-3">
                  {g.items.filter((l) => progressByLesson.get(l.id)?.completed).length}/{g.items.length}
                </span>
              </div>
              <ul className="divide-y divide-line">
                {g.items.map((lesson) => {
                  const row = progressByLesson.get(lesson.id)
                  const done = !!row?.completed
                  const stepsDone = Math.min(row?.stepsDone ?? 0, lesson.steps.length)
                  return (
                    <li key={lesson.id}>
                      <Link to={`/lessons/${lesson.id}`} className="row-link flex items-center gap-3 px-3.5 py-3 hover:bg-raise">
                        {done ? (
                          <CheckCircle size={24} weight="fill" className="shrink-0 text-accent-mark" aria-hidden="true" />
                        ) : (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-line bg-panel-2" aria-hidden="true">
                            <BookOpen size={14} className="text-fg-3" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold leading-snug text-fg">{localize(lesson.title, lang, `lessons.${lesson.id}.title`)}</div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-fg-3">{localize(lesson.intro, lang, `lessons.${lesson.id}.intro`)}</p>
                          <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-fg-3">
                            <span className="tabular">
                              {done ? t('lessons.completed', 'Completed') : stepsDone > 0 ? `${stepsDone}/${lesson.steps.length}` : `${lesson.steps.length} ${t('lessons.steps', 'steps')}`}
                            </span>
                            {stepsDone > 0 && !done && (
                              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-raise-2" aria-hidden="true">
                                <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((stepsDone / lesson.steps.length) * 100)}%` }} />
                              </span>
                            )}
                          </div>
                        </div>
                        <RowChevron />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          ))}
        </section>

        <section className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-base font-bold text-fg">{t('lessons.manualLessons.heading', 'My opening lessons')}</h2>
            <Link to="/openings/create" className="btn btn-sm !min-h-10">
              <Plus size={16} weight="bold" aria-hidden="true" /> {t('openings.manual.addManual')}
            </Link>
          </div>
          {!hasMine && (
            <Panel className="flex items-center justify-between gap-3 p-4">
              <p className="text-sm text-fg-2">{t('openings.manual.empty')}</p>
              <Link to="/lessons/create" className="btn btn-sm shrink-0">{t('lessons.manualLessons.newLesson', 'Create lesson')}</Link>
            </Panel>
          )}
          {manualOpenings.length > 0 && (
            <Panel className="divide-y divide-line overflow-hidden">
              {manualOpenings.flatMap((opening) => opening.lines.map((line) => (
                <Link
                  key={`${opening.id}:${line.id}`}
                  to={`/openings/mine/${encodeURIComponent(opening.id)}/${encodeURIComponent(line.id)}`}
                  className="row-link flex items-center justify-between gap-3 px-4 py-3 hover:bg-raise"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-fg">{line.label || opening.name}</span>
                    <span className="block truncate text-xs text-fg-3">{opening.name}{opening.eco ? ` · ECO ${opening.eco}` : ''}</span>
                  </span>
                  <RowChevron />
                </Link>
              )))}
            </Panel>
          )}
          {userLessons.length > 0 && (
            <Panel className="divide-y divide-line overflow-hidden">
              {userLessons.map((lesson) => (
                <div key={lesson.id} className="flex items-center gap-1 pr-2">
                  <Link to={`/lessons/mine/${lesson.id}`} className="row-link min-w-0 flex-1 px-4 py-3 hover:bg-raise">
                    <div className="truncate font-semibold text-fg">{lesson.title}</div>
                    <div className="truncate text-xs text-fg-3">{lesson.openingName} · {lesson.chapter}</div>
                    <div className="mt-0.5 truncate text-[11px] text-fg-3">{lesson.sans.length} {t('lessons.manualLessons.plies')} · {lesson.sans.slice(0, 6).join(' ')}{lesson.sans.length > 6 ? ' …' : ''}</div>
                  </Link>
                  <Link className="btn btn-ghost btn-icon !min-h-10 !min-w-10 shrink-0" to={`/lessons/create?id=${encodeURIComponent(lesson.id)}`} aria-label={`${t('lessons.manualLessons.edit')} ${lesson.title}`} title={t('lessons.manualLessons.edit')}>
                    <PencilSimple size={18} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon !min-h-10 !min-w-10 shrink-0"
                    onClick={() => void removeLesson(lesson.id)}
                    aria-label={`${t('common.delete')} ${lesson.title}`}
                    title={t('common.delete')}
                  >
                    <Trash size={18} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </Panel>
          )}
        </section>
      </div>
    </div>
  )
}
