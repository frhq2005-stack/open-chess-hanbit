import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowsClockwise, Target } from '@phosphor-icons/react'
import { db } from '../../db/db'
import type { SrsRow } from '../../db/db'
import { EmptyState, PageHeader, Panel, SectionTitle } from '../../ui/kit'
import { StudyTags, type StudyDomain } from '../catalog/StudyTaxonomy'

const DOMAIN: Record<SrsRow['kind'], StudyDomain> = {
  puzzle: 'tactic',
  lesson: 'lesson',
  endgame: 'endgame',
  trap: 'trap',
  opening: 'opening',
  review: 'review',
}

function linkFor(row: SrsRow): string {
  const [id] = row.refId.split(':')
  switch (row.kind) {
    case 'puzzle': return '/puzzles/review'
    case 'lesson': return `/lessons/${id}`
    case 'endgame': return `/endgames/${id}`
    case 'trap': return `/traps/${id}`
    case 'opening': return `/openings/lesson/${id}`
    case 'review': return `/review/${id.split(':')[0]}?ply=${id.split(':')[1] ?? 0}`
  }
}

function labelFor(row: SrsRow): string {
  const [id, extra] = row.refId.split(':')
  const base = id.replace(/-/g, ' ')
  return extra ? `${base} #${Number(extra) + 1}` : base
}

export default function ReviewDue() {
  const { t } = useTranslation()
  const rows = useLiveQuery(async () => {
    const now = Date.now()
    const all = await db.srs.where('due').belowOrEqual(now).toArray()
    return all.filter((r) => !r.deleted).sort((a, b) => a.due - b.due).slice(0, 100)
  }, [])

  const groups = useMemo(() => {
    const m = new Map<SrsRow['kind'], SrsRow[]>()
    for (const r of rows ?? []) {
      const k = r.kind
      m.set(k, [...(m.get(k) ?? []), r])
    }
    return [...m.entries()]
  }, [rows])

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={t('training.reviewDue', 'Due for review')} back="/training" sub={t('training.reviewDueIntro', 'Clear due items to keep your learning fresh.')} />
      <div className="grid gap-4 px-4 lg:px-6">
        {!rows ? <Panel className="p-4 text-sm text-fg-3">…</Panel> : rows.length === 0 ? (
          <Panel>
            <EmptyState icon={<Target size={28} weight="bold" />} text={t('puzzles.reviewEmpty', 'No items are due for review right now.')}>
              <Link to="/training" className="btn btn-primary">{t('training.title', 'Training')}</Link>
            </EmptyState>
          </Panel>
        ) : (
          <>
            <Panel className="p-4">
              <p className="text-sm text-fg-2">{t('training.reviewDueIntro', 'These items are scheduled by FSRS. Review them now to strengthen memory (mistake → drill → re-test).')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/puzzles/review" className="btn btn-primary btn-sm"><ArrowsClockwise size={16} aria-hidden="true" /> {t('puzzles.review', 'Review puzzles')}</Link>
                <Link to="/puzzles/mistakes" className="btn btn-sm !min-h-11">{t('puzzles.mistakes', 'Mistakes')}</Link>
              </div>
            </Panel>
            {groups.map(([kind, items]) => (
              <Panel key={kind} className="p-4">
                <SectionTitle>{kind} ({items.length})</SectionTitle>
                <StudyTags className="mt-2" domain={DOMAIN[kind]} state="due" />
                <ul className="mt-2 space-y-2">
                  {items.slice(0, 12).map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate capitalize text-fg-2">{labelFor(r)}</span>
                      <Link to={linkFor(r)} className="btn btn-sm !min-h-11">{t('common.open', 'Open')}</Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
