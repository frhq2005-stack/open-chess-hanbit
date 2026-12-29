import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CourseSession } from './OpeningLesson'
import type { TreeNode } from './packCatalog'
import { getManualOpening, parseManualLine, type ManualOpening, type ManualOpeningLine } from './manualOpenings'

function lineTree(line: ManualOpeningLine): TreeNode[] {
  const roots: TreeNode[] = []
  let siblings = roots
  const sans = parseManualLine(line.pgn)
  sans.forEach((san, index) => {
    const note = line.notes[index]?.trim()
    const node: TreeNode = { san, ...(note ? { comment: { en: note } } : {}) }
    siblings.push(node)
    if (index < sans.length - 1) {
      node.children = []
      siblings = node.children
    }
  })
  return roots
}

export default function ManualOpeningPlayer() {
  const { openingId, lineId } = useParams()
  const { t } = useTranslation()
  const [opening, setOpening] = useState<ManualOpening>()
  const [line, setLine] = useState<ManualOpeningLine>()
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    if (!openingId || !lineId) {
      setLoaded(true)
      return
    }
    getManualOpening(openingId)
      .then((saved) => {
        if (!active) return
        setOpening(saved)
        setLine(saved?.lines.find((item) => item.id === lineId))
      })
      .catch((reason: unknown) => {
        console.error(reason)
        if (active) setError(true)
      })
      .finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [openingId, lineId])

  if (!loaded) return <div className="p-4 text-sm text-fg-2">{t('common.loading')}</div>
  if (error || !opening || !line) {
    return (
      <div className="grid gap-3 p-4 text-sm text-fg-2">
        <p>{error ? t('openings.manual.loadError') : t('lessons.notFound')}</p>
        <Link className="btn btn-secondary w-fit" to="/openings">{t('openings.title')}</Link>
      </div>
    )
  }

  const chapter = {
    id: line.id,
    title: line.label || (line.kind === 'main' ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation')),
    tree: lineTree(line),
  }
  return (
    <CourseSession
      entry={{
        id: opening.id,
        name: `${opening.name} · ${chapter.title}`,
        eco: opening.eco,
        color: opening.color,
        family: opening.id,
        tracking: { kind: 'lesson', refId: `${opening.id}:${line.id}`, openingId: opening.id },
      }}
      pack={{ summary: { en: opening.summary || opening.name }, chapters: [chapter] }}
      relatedPuzzles={[]}
      back="/openings"
    />
  )
}
