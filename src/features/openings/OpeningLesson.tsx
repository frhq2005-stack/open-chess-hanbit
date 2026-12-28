import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'
import { loadCatalog, loadPack, localized, type OpeningPack, type PackEntry, type TreeNode } from './packCatalog'
import { useSettings } from '../../settings'

type Mode = 'lesson' | 'practice'

export interface CourseTree {
  san: string
  uci: string
  fen: string
  children: CourseTree[]
  comment?: string
}

export function buildTree(startFen: string, sans: string[], comment?: string): CourseTree {
  const game = new Chess(startFen)
  const root: CourseTree = { san: '', uci: '', fen: game.fen(), children: [] }
  let cursor = root.children
  sans.forEach((san, i) => {
    const move = game.move(san)
    const node: CourseTree = {
      san: move.san,
      uci: move.from + move.to + (move.promotion ?? ''),
      fen: game.fen(),
      children: [],
    }
    if (i === sans.length - 1 && comment) node.comment = comment
    cursor.push(node)
    cursor = node.children
  })
  return root
}

function countMoves(nodes: CourseTree[]): number {
  return nodes.reduce((n, node) => n + 1 + countMoves(node.children), 0)
}

function flattenLine(nodes: TreeNode[]): { san: string; comment?: string }[] {
  const out: { san: string; comment?: string }[] = []
  let cur: TreeNode | undefined = nodes[0]
  while (cur) {
    out.push({ san: cur.san, comment: cur.comment ? String(cur.comment.en ?? cur.comment.es ?? '') : undefined })
    cur = cur.children?.[0]
  }
  return out
}

export { countMoves as n, buildTree as r }

export function CourseSession({
  entry,
  pack,
  tree: _tree,
  side,
  mode: initialMode,
  back = '/openings?tab=library',
}: {
  entry: Pick<PackEntry, 'id' | 'name' | 'eco' | 'color' | 'family'>
  pack: Pick<OpeningPack, 'summary' | 'chapters'> & Partial<Pick<OpeningPack, 'traps'>>
  tree: CourseTree
  side?: 'w' | 'b'
  onSide?: (s: 'w' | 'b') => void
  mode?: Mode
  onMode?: (m: Mode) => void
  fromPath?: string[]
  scope?: string | null
  back?: string
}) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [mode, setMode] = useState<Mode>(initialMode ?? 'lesson')
  const [chapterIdx, setChapterIdx] = useState(0)
  const [ply, setPly] = useState(0)

  const chapters = pack.chapters ?? []
  const chapter = chapters[chapterIdx]
  const line = useMemo(() => flattenLine(chapter?.tree ?? []), [chapter])
  const shown = line.slice(0, ply)
  const view = useMemo(() => {
    const game = new Chess()
    for (const node of shown) {
      try { game.move(node.san) } catch { break }
    }
    const hist = game.history({ verbose: true })
    const last = hist[hist.length - 1]
    return { fen: game.fen(), lastMove: last ? [last.from, last.to] as [string, string] : null }
  }, [shown])

  const atEnd = ply >= line.length
  const atStart = ply <= 0
  const comment = line[ply - 1]?.comment

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <PageHeader title={entry.name} back={back} />
      <BoardLayout
        board={<Board fen={view.fen} orientation={side ?? entry.color ?? 'w'} lastMove={view.lastMove} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="text-sm font-bold">{entry.name} <span className="text-fg-3">{entry.eco}</span></div>
              <p className="mt-1 text-sm text-fg-2">{localized(pack.summary, lang)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={`btn ${mode === 'lesson' ? 'btn-primary' : ''}`} onClick={() => setMode('lesson')}>{t('lessons.lesson', 'Lesson')}</button>
                <button className={`btn ${mode === 'practice' ? 'btn-primary' : ''}`} onClick={() => { setMode('practice'); setPly(0) }}>{t('lessons.practice', 'Practice')}</button>
              </div>
            </Panel>
            <Panel className="p-4">
              {chapters.length > 1 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {chapters.map((c, i) => (
                    <button key={c.id} className={`btn btn-sm ${i === chapterIdx ? 'btn-primary' : ''}`} onClick={() => { setChapterIdx(i); setPly(0) }}>{c.title}</button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button className="btn" onClick={() => setPly((p) => Math.max(0, p - 1))} disabled={atStart}>{t('review.prev')}</button>
                <button className="btn btn-primary" onClick={() => setPly((p) => Math.min(line.length, p + 1))} disabled={atEnd}>{t('review.next')}</button>
                <button className="btn" onClick={() => setPly(0)}>{t('review.start')}</button>
              </div>
              <div className="mt-3 font-mono text-xs text-fg-2 break-words">{line.map((n) => n.san).join(' ')}</div>
              {comment && <p className="mt-3 text-sm text-fg-2">{comment}</p>}
            </Panel>
          </div>
        }
      />
    </div>
  )
}

export default function OpeningLesson() {
  const { packId } = useParams<{ packId: string }>()
  const [sp] = useSearchParams()
  const { t } = useTranslation()
  const [entry, setEntry] = useState<PackEntry | null>(null)
  const [pack, setPack] = useState<OpeningPack | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let on = true
    loadCatalog()
      .then(async (catalog) => {
        const found = catalog.find((p) => p.id === packId) ?? null
        if (!found) throw new Error('not found')
        if (on) setEntry(found)
        const loaded = await loadPack(found)
        if (on) setPack(loaded)
      })
      .catch((e: unknown) => { if (on) setError(e instanceof Error ? e.message : String(e)) })
    return () => { on = false }
  }, [packId])

  if (error) return <div className="p-4 text-sm text-fg-2">{error}</div>
  if (!entry || !pack) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>

  const mode = sp.get('mode') === 'practice' ? 'practice' : 'lesson'
  const root: CourseTree = { san: '', uci: '', fen: '', children: [] }
  for (const ch of pack.chapters) {
    if (ch.tree?.length) root.children.push(...(ch.tree as unknown as CourseTree[]))
  }
  return <CourseSession entry={entry} pack={pack} tree={root} side={entry.color} mode={mode} back="/openings?tab=library" />
}
