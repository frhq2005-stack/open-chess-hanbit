import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CourseSession } from '../openings/OpeningLesson'
import type { TreeNode } from '../openings/packCatalog'
import { loadCourseIndex, loadCourseLessons, loadCoursePaths, type CourseIndex, type CourseLesson, type CoursePathStep } from './courseV2'

function buildLineTree(steps: CoursePathStep[]): TreeNode[] {
  if (steps.length === 0) return []
  const root: TreeNode = { san: steps[0].san }
  let cur = root
  for (let i = 1; i < steps.length; i++) {
    const next: TreeNode = { san: steps[i].san }
    cur.children = [next]
    cur = next
  }
  return [root]
}

export default function CourseLessonPage() {
  const { slug = '', lessonId = '' } = useParams()
  const { t } = useTranslation()
  const [index, setIndex] = useState<CourseIndex | null>(null)
  const [lesson, setLesson] = useState<CourseLesson | null>(null)
  const [path, setPath] = useState<CoursePathStep[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setError(null)
    Promise.all([loadCourseIndex(slug), loadCourseLessons(slug), loadCoursePaths(slug)]).then(([idx, lessons, paths]) => {
      if (!alive) return
      setIndex(idx)
      const l = lessons[decodeURIComponent(lessonId)] ?? lessons[lessonId]
      if (!l) { setError('Lesson not found'); return }
      setLesson(l)
      setPath(paths[l.lineId] ?? [])
      try { localStorage.setItem(`hanbit-course:${slug}:lastLesson`, lessonId) } catch {}
    }).catch((e) => { if (alive) setError(String(e)) })
    return () => { alive = false }
  }, [slug, lessonId])

  const tree = useMemo(() => buildLineTree(path ?? []), [path])

  if (error) return <div className="grid gap-3 p-4 text-sm text-fg-2"><p>{error}</p><Link className="btn btn-secondary w-fit" to={`/courses/${slug}`}>{t('common.back', 'Back')}</Link></div>
  if (!index || !lesson || !path) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>

  const chapter = { id: lesson.lineId, title: lesson.title, tree }
  const sans = path.map((s) => s.san)

  return (
    <CourseSession
      entry={{
        id: `course-${slug}`,
        name: index.name,
        eco: '',
        color: index.color,
        family: slug,
        tracking: { kind: 'lesson', refId: `course:${slug}:${lessonId}`, openingId: slug },
      }}
      pack={{ summary: { en: index.name }, chapters: [chapter] }}
      initialLine={sans}
      relatedPuzzles={[]}
      back={`/courses/${slug}`}
    />
  )
}
