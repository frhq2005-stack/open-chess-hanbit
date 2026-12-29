import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader, Panel, RowChevron, toast } from '../../ui/kit'
import { deleteManualOpening, getManualOpening, parseManualLine, type ManualOpening } from './manualOpenings'

function chapterNumbers(lines: ManualOpening['lines']): string[] {
  const result: string[] = []
  const branchCounters = new Map<string, number>()
  const lineSans = (pgn: string) => { try { return parseManualLine(pgn) } catch { return [] as string[] } }
  for (let i = 0; i < lines.length; i++) {
    const sans = lineSans(lines[i].pgn)
    if (i === 0) { result.push('1'); continue }
    let bestIdx = 0
    let bestLen = 0
    for (let j = 0; j < i; j++) {
      const prev = lineSans(lines[j].pgn)
      let len = 0
      while (len < sans.length && len < prev.length && sans[len] === prev[len]) len++
      if (len > bestLen) { bestLen = len; bestIdx = j }
    }
    const parentNum = result[bestIdx] || '1'
    const key = `${bestIdx}:${bestLen}`
    const n = (branchCounters.get(key) ?? 0) + 1
    branchCounters.set(key, n)
    result.push(`${parentNum}.${n}`)
  }
  return result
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

  const numbers = useMemo(() => opening ? chapterNumbers(opening.lines) : [], [opening])

  if (opening === undefined) return <div className="p-4 text-sm text-fg-2">{t('common.loading')}</div>
  if (!opening) return <div className="p-4 text-sm text-fg-2">{t('lessons.notFound')}</div>

  return (
    <div className="mx-auto max-w-4xl pb-8">
      <PageHeader title={opening.name} back="/openings" />
      <div className="grid gap-4 px-4 lg:px-6">
        <Panel className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${opening.color==='w' ? 'bg-raise text-fg border border-line' : 'bg-fg text-bg'}`}>{opening.color === 'w' ? t('common.white') : t('common.black')}</span>
            {opening.eco && <span className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-3 font-mono">ECO {opening.eco}</span>}
            <span className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-3">{opening.lines.length} {t('openings.manual.lines', 'lines')}</span>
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
            {opening.lines.map((line, i) => {
              const num = numbers[i] || String(i + 1)
              const depth = num.split('.').length - 1
              let moveCount = 0
              try { moveCount = parseManualLine(line.pgn).length } catch { moveCount = 0 }
              return (
                <Link key={line.id} className="row-link flex items-center gap-3 px-4 py-3 hover:bg-raise" to={`/openings/mine/${encodeURIComponent(opening.id)}/${encodeURIComponent(line.id)}`}>
                  <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${line.kind === 'main' ? 'bg-accent/15 text-accent-mark' : 'bg-raise text-fg-2 border border-line'}`}>{num}</span>
                  <div className="min-w-0 flex-1" style={{ paddingLeft: Math.min(depth, 4) * 10 }}>
                    <div className="font-semibold [overflow-wrap:anywhere]">{line.label || (line.kind === 'main' ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation'))}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${line.kind === 'main' ? 'bg-accent/10 text-accent-mark' : 'bg-raise border border-line text-fg-2'}`}>{line.kind === 'main' ? t('lessons.manualLessons.mainLine') : t('lessons.manualLessons.variation')}</span>
                      {depth > 0 && <span>{t('openings.manual.subVariation', 'Sub-variation')}</span>}
                      <span>{moveCount} {t('common.moves', 'moves')}</span>
                    </div>
                  </div>
                  <RowChevron />
                </Link>
              )
            })}
          </Panel>
        </div>
      </div>
    </div>
  )
}
