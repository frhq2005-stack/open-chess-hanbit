import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'
import { loadCatalog, loadPack, localized, type OpeningPack, type PackEntry, type TreeNode } from './packCatalog'
import { useSettings } from '../../settings'
import { play, playMoveSound } from '../../chess/sounds'

type Mode = 'learn' | 'practice' | 'explore'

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
  const [mode, setMode] = useState<Mode>(initialMode ?? 'learn')
  const [chapterIdx, setChapterIdx] = useState(0)
  const [ply, setPly] = useState(0)
  const [exploreFen, setExploreFen] = useState<string | null>(null)
  const [exploreLast, setExploreLast] = useState<[string, string] | null>(null)
  const [note, setNote] = useState<string | null>(null)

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
    return { fen: game.fen(), lastMove: last ? [last.from, last.to] as [string, string] : null, turn: game.turn() }
  }, [shown])

  useEffect(() => { setPly(0); setExploreFen(null); setExploreLast(null); setNote(null) }, [chapterIdx, mode])

  const atEnd = ply >= line.length
  const atStart = ply <= 0
  const comment = line[ply - 1]?.comment
  const expected = line[ply]?.san

  const fen = exploreFen ?? view.fen
  const lastMove = exploreFen ? exploreLast : view.lastMove
  const orientation = side ?? entry.color ?? 'w'

  function resetExplore() {
    setExploreFen(null)
    setExploreLast(null)
    setNote(null)
  }

  function onMove(from: string, to: string, promotion?: string) {
    // in learn mode, accept the expected move to advance; otherwise go into explore
    const baseFen = exploreFen ?? view.fen
    const g = new Chess(baseFen)
    let m
    try { m = g.move({ from, to, promotion }) } catch { return }
    if (!m) return
    playMoveSound(m)

    if (!exploreFen && mode !== 'explore' && expected) {
      // accept the expected move by SAN
      if (m.san === expected) {
        setPly((p) => p + 1)
        setNote(null)
        if (ply + 1 >= line.length) play('correct')
        return
      }
      // wrong move in practice mode: show it but mark as exploration/wrong
      if (mode === 'practice') {
        setExploreFen(g.fen())
        setExploreLast([from, to])
        setNote(t('lessons.wrongMove', 'Not the expected move. Try again or explore.'))
        play('wrong')
        return
      }
    }

    // explore mode / free move
    setExploreFen(g.fen())
    setExploreLast([from, to])
    setNote(mode === 'explore' ? null : t('openings.exploring', 'Exploring — reset to return to the line.'))
  }

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <PageHeader title={entry.name} back={back} />
      <BoardLayout
        board={<Board fen={fen} orientation={orientation} lastMove={lastMove} movable="both" onMove={onMove} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="text-sm font-bold">{entry.name} <span className="text-fg-3">{entry.eco}</span></div>
              <p className="mt-1 text-sm text-fg-2">{localized(pack.summary, lang)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={`btn ${mode === 'learn' ? 'btn-primary' : ''}`} onClick={() => setMode('learn')}>{t('lessons.lesson', 'Learn')}</button>
                <button className={`btn ${mode === 'practice' ? 'btn-primary' : ''}`} onClick={() => { setMode('practice'); setPly(0); resetExplore() }}>{t('lessons.practice', 'Practice')}</button>
                <button className={`btn ${mode === 'explore' ? 'btn-primary' : ''}`} onClick={() => { setMode('explore'); resetExplore() }}>{t('analysis.explore', 'Explore')}</button>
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
                <button className="btn" onClick={() => { resetExplore(); setPly((p) => Math.max(0, p - 1)) }} disabled={atStart && !exploreFen}>{t('review.prev')}</button>
                <button className="btn btn-primary" onClick={() => { resetExplore(); setPly((p) => Math.min(line.length, p + 1)) }} disabled={atEnd}>{t('review.next')}</button>
                <button className="btn" onClick={() => { resetExplore(); setPly(0) }}>{t('review.start')}</button>
                {exploreFen && <button className="btn" onClick={resetExplore}>{t('common.reset', 'Reset')}</button>}
              </div>

              {mode === 'practice' && expected && !exploreFen && (
                <p className="mt-3 text-sm text-fg-2">{t('openings.yourMove', 'Play the next move on the board.')} <span className="font-semibold text-fg">({orientation === 'w' ? t('common.white') : t('common.black')})</span></p>
              )}

              <div className="mt-3 flex flex-wrap gap-x-1 gap-y-0.5 font-mono text-xs text-fg-2">
                {line.map((n, i) => {
                  const moveNo = Math.floor(i / 2) + 1
                  const isWhite = i % 2 === 0
                  const active = i === ply - 1
                  return (
                    <span key={i} className={active ? 'rounded bg-accent-soft px-1 font-bold text-accent-mark' : ''}>
                      {isWhite ? `${moveNo}. ` : ''}{n.san}
                    </span>
                  )
                })}
              </div>

              {note && <p className="mt-3 text-sm text-warn">{note}</p>}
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

  const mode = sp.get('mode') === 'practice' ? 'practice' : 'learn'
  const root: CourseTree = { san: '', uci: '', fen: '', children: [] }
  for (const ch of pack.chapters) {
    if (ch.tree?.length) root.children.push(...(ch.tree as unknown as CourseTree[]))
  }
  return <CourseSession entry={entry} pack={pack} tree={root} side={entry.color} mode={mode} back="/openings?tab=library" />
}
