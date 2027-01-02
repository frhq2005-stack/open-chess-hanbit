import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PieceIcon } from '../../board/PieceIcon'
import { PageHeader, Panel, RowChevron, toast } from '../../ui/kit'
import { deleteManualOpening, getManualOpening, parseManualLine, type ManualOpening } from './manualOpenings'

type LineNode = { line: ManualOpening['lines'][number]; index: number; num: string; depth: number; children: LineNode[] }

function lineSans(pgn: string) { try { return parseManualLine(pgn) } catch { return [] as string[] } }

function buildLineTree(lines: ManualOpening['lines']): LineNode[] {
  const nodes: LineNode[] = lines.map((line, index) => ({ line, index, num: String(index + 1), depth: 0, children: [] }))
  const branchCounters = new Map<string, number>()
  const roots: LineNode[] = []
  for (let i = 0; i < nodes.length; i++) {
    const sans = lineSans(lines[i].pgn)
    if (i === 0) { nodes[i].num = lines[i].chapter?.trim() || '1'; nodes[i].depth = 0; roots.push(nodes[i]); continue }
    let bestIdx = 0
    let bestLen = -1
    for (let j = 0; j < i; j++) {
      const prev = lineSans(lines[j].pgn)
      let len = 0
      while (len < sans.length && len < prev.length && sans[len] === prev[len]) len++
      if (len > bestLen) { bestLen = len; bestIdx = j }
    }
    const parent = nodes[bestIdx]
    const key = `${bestIdx}:${bestLen}`
    const n = (branchCounters.get(key) ?? 0) + 1
    branchCounters.set(key, n)
    const auto = `${parent.num}.${n}`
    nodes[i].num = lines[i].chapter?.trim() || auto
    nodes[i].depth = parent.depth + 1
    parent.children.push(nodes[i])
  }
  // any orphan (shouldn't happen) go to roots
  for (const n of nodes) if (n.index !== 0 && !roots.includes(n) && !nodes.some(p => p.children.includes(n))) roots.push(n)
  return roots
}

function LineRow({ node, openingId, t }: { node: LineNode; openingId: string; t: any }) {
  const [open, setOpen] = useState(false)
  const moveCount = lineSans(node.line.pgn).length
  const hasChildren = node.children.length > 0
  const isMain = node.line.kind === 'main' || node.depth === 0
  return (
    <div>
      <div className={`flex items-center gap-2 px-4 py-3 ${node.depth > 0 ? 'bg-panel-2/40' : ''}`} style={{ paddingLeft: 16 + Math.min(node.depth, 4) * 18 }}>
        {hasChildren ? (
          <button className="btn btn-ghost btn-sm !min-h-8 !min-w-8 !px-0 shrink-0" aria-label={open ? 'Collapse' : 'Expand'} onClick={() => setOpen(v => !v)}>
            <span className={`inline-block text-fg-3 transition-transform ${open ? 'rotate-90' : ''}`}>▸</span>
          </button>
        ) : <span className="w-8 shrink-0" />}
        <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${isMain ? 'bg-accent/15 text-accent-mark' : 'bg-raise text-fg-2 border border-line'}`}>{node.num}</span>
        <Link className="min-w-0 flex-1" to={`/openings/mine/${encodeURIComponent(openingId)}/${encodeURIComponent(node.line.id)}`}>
          <div className="font-semibold [overflow-wrap:anywhere]">{node.line.label || (node.line.kind === 'main' ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation'))}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-3">
            <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${isMain ? 'bg-accent/10 text-accent-mark' : 'bg-raise border border-line text-fg-2'}`}>{node.line.kind === 'main' ? t('lessons.manualLessons.mainLine') : (node.line.kind === 'sub-variation' || node.depth > 1 ? t('openings.manual.subVariation', 'Sub-variation') : t('lessons.manualLessons.variation'))}</span>
            {node.line.frequency === 'common' && <span className="inline-flex rounded-full bg-green-500/10 border border-green-500/20 px-2 py-0.5 font-semibold text-green-700 dark:text-green-400">{t('openings.manual.common', 'Common')}</span>}
            {node.line.frequency === 'rare' && <span className="inline-flex rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-400">{t('openings.manual.rare', 'Rare')}</span>}
            <span>{moveCount} {t('common.moves', 'moves')}</span>
          </div>
        </Link>
        <RowChevron />
      </div>
      {hasChildren && open && (
        <div className="border-t border-line/60">
          {node.children.map((child) => <LineRow key={child.line.id} node={child} openingId={openingId} t={t} />)}
        </div>
      )}
    </div>
  )
}

export default function ManualOpeningDetail() {
  const { openingId } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [opening, setOpening] = useState<ManualOpening | null | undefined>(undefined)

  useEffect(() => {
    let on = true
    if (!openingId) { setOpening(null); return }
    getManualOpening(openingId).then((o) => { if (on) setOpening(o ?? null) }).catch(() => { if (on) setOpening(null) })
    return () => { on = false }
  }, [openingId])

  const roots = useMemo(() => opening ? buildLineTree(opening.lines) : [], [opening])

  if (opening === undefined) return <div className="p-4 text-sm text-fg-2">{t('common.loading')}</div>
  if (!opening) return <div className="p-4 text-sm text-fg-2">{t('lessons.notFound')}</div>

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={opening.name} back="/openings" sub={t('openings.manual.detailIntro', 'Review this opening and its saved lines.')} />
      <div className="grid gap-4 px-4 lg:px-6">
        <Panel className="p-4">
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-xl border border-line bg-panel-2 p-2">
              <PieceIcon piece="k" color={opening.color} size={40} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-fg">{opening.color === 'w' ? t('common.white') : t('common.black')}</span>
                {opening.eco && <span className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-3 font-mono">ECO {opening.eco}</span>}
                <span className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-3">{opening.lines.length} {t('openings.manual.lines', 'lines')}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(opening.tags ?? []).length > 0 ? (opening.tags ?? []).map(tag => (
                  <span key={tag} className="rounded-full bg-raise border border-line px-2 py-0.5 text-xs text-fg-2">{tag}</span>
                )) : <span className="text-xs text-fg-3">{t('openings.manual.noTags', 'No tags yet — add tags in Edit.')}</span>}
              </div>
            </div>
          </div>
          {opening.summary && <p className="mt-3 text-sm text-fg-2">{opening.summary}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className="btn btn-primary" to={`/openings/mine/${encodeURIComponent(opening.id)}/${encodeURIComponent(opening.lines[0]?.id ?? '')}`}>{t('openings.startPractice', 'Start practice')}</Link>
            <Link className="btn btn-secondary" to={`/openings/create?id=${encodeURIComponent(opening.id)}`}>{t('lessons.manualLessons.edit')}</Link>
            <Link className="btn btn-secondary" to="/puzzles">{t('nav.puzzles', 'Puzzles')}</Link>
            <button className="btn btn-ghost" onClick={async () => { if (!window.confirm(t('openings.manual.deleteConfirm', { name: opening.name }))) return; try { await deleteManualOpening(opening.id); navigate('/openings', { replace: true }) } catch { toast(t('common.error'), 'error') } }}>{t('common.delete')}</button>
          </div>
        </Panel>

        <div>
          <h2 className="mb-2 text-sm font-bold text-fg-3">{t('openings.chapters', 'Chapters / Lines')}</h2>
          <Panel className="divide-y divide-line overflow-hidden">
            {roots.map((node) => <LineRow key={node.line.id} node={node} openingId={opening.id} t={t} />)}
          </Panel>
        </div>
      </div>
    </div>
  )
}
