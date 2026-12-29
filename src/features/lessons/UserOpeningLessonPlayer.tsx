import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CourseSession } from '../openings/OpeningLesson'
import type { TreeNode } from '../openings/packCatalog'
import { getUserOpeningLesson, type UserOpeningLesson } from './userOpeningLessons'

function lessonTree(lesson: UserOpeningLesson): TreeNode[] {
  const roots: TreeNode[] = []
  let siblings = roots
  lesson.sans.forEach((san, index) => {
    const note = lesson.notes[index]?.trim()
    const node: TreeNode = { san, ...(note ? { comment: { en: note } } : {}) }
    siblings.push(node)
    if (index < lesson.sans.length - 1) {
      node.children = []
      siblings = node.children
    }
  })
  return roots
}

export default function UserOpeningLessonPlayer() {
  const { id } = useParams()
  const { t } = useTranslation()
  const [lesson, setLesson] = useState<UserOpeningLesson>()
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    if (!id) {
      setLoaded(true)
      return
    }
    getUserOpeningLesson(id)
      .then((item) => { if (active) setLesson(item) })
      .catch((e: unknown) => { if (active) { console.error(e); setError(true) } })
      .finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [id])

  if (!loaded) return <div className="p-4 text-sm text-fg-2">{t('common.loading')}</div>
  if (error || !lesson) {
    return (
      <div className="grid gap-3 p-4 text-sm text-fg-2">
        <p>{error ? t('lessons.manualLessons.loadError') : t('lessons.notFound')}</p>
        <Link className="btn btn-secondary w-fit" to="/lessons">{t('lessons.manualLessons.heading')}</Link>
      </div>
    )
  }

  const chapter = { id: lesson.chapterId, title: lesson.chapter, tree: lessonTree(lesson) }
  return (
    <CourseSession
      entry={{
        id: lesson.id,
        name: lesson.title,
        eco: lesson.eco,
        color: lesson.color,
        family: lesson.packId,
        tracking: { kind: 'lesson', refId: lesson.id, openingId: lesson.packId },
      }}
      pack={{ summary: { en: lesson.openingName }, chapters: [chapter] }}
      relatedPuzzles={[]}
      back="/lessons"
    />
  )
}
