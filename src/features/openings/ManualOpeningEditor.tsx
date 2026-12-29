import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardShell, MenuButton } from '../../ui/BoardShell'
import { ManualOpeningError, getManualOpening, parseManualLine, saveManualOpening, type ManualOpeningDraft } from './manualOpenings'
import { toast } from '../../ui/kit'

type LineDraft = ManualOpeningDraft['lines'][number] & { notesText: string }
type EditorSheet = 'details' | 'tree' | null

function blankLine(): LineDraft {
  return { kind: 'main', label: '', pgn: '', notes: [], notesText: '' }
}

function toPgn(sans: string[]) {
  return sans.map((san, index) => `${index % 2 === 0 ? `${Math.floor(index / 2) + 1}. ` : ''}${san}`).join(' ')
}

function lineSans(line: LineDraft | undefined) {
  if (!line?.pgn.trim()) return []
  try {
    return parseManualLine(line.pgn)
  } catch {
    return []
  }
}

function positionAt(sans: string[]) {
  const chess = new Chess()
  let lastMove: [string, string] | null = null
  for (const san of sans) {
    try {
      const move = chess.move(san)
      lastMove = [move.from, move.to]
    } catch {
      break
    }
  }
  return { fen: chess.fen(), lastMove }
}

function moveLabel(san: string, index: number) {
  return `${Math.floor(index / 2) + 1}${index % 2 === 0 ? '.' : '...'} ${san}`
}

function branchLabelFrom(prefix: string[], nextSan?: string) {
  if (!prefix.length) return nextSan ? `Variation: ${moveLabel(nextSan, 0)}` : 'Variation'
  const lastIdx = prefix.length - 1
  const last = moveLabel(prefix[lastIdx], lastIdx)
  if (nextSan) return `Variation at ${moveLabel(nextSan, prefix.length)} (after ${last})`
  return `Variation after ${last}`
}

function chapterNumbers(lines: LineDraft[]): string[] {
  // Build a simple hierarchical number: main line = "1", variations get 1.1, 1.2 based on branch point order.
  const result: string[] = []
  const branchCounters = new Map<string, number>() // key = prefixKey => count
  for (let i = 0; i < lines.length; i++) {
    const sans = lineSans(lines[i])
    if (i === 0) { result.push('1'); continue }
    // find longest common prefix with any previous line
    let bestIdx = 0
    let bestLen = 0
    for (let j = 0; j < i; j++) {
      const prev = lineSans(lines[j])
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

export default function ManualOpeningEditor() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const editId = search.get('id')
  const [name, setName] = useState('')
  const [eco, setEco] = useState('')
  const [summary, setSummary] = useState('')
  const [color, setColor] = useState<'w' | 'b'>('w')
  const [tags, setTags] = useState<string[]>([])
  const [lines, setLines] = useState<LineDraft[]>([blankLine()])
  const [activeLineIndex, setActiveLineIndex] = useState(0)
  const [activePly, setActivePly] = useState(0)
  const [sheet, setSheet] = useState<EditorSheet>(null)
  const [loaded, setLoaded] = useState(!editId)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<Array<{ lines: LineDraft[]; activeLineIndex: number; activePly: number }>>([])
  const [autoNumber, setAutoNumber] = useState(true)

  useEffect(() => {
    if (!editId) return
    let active = true
    getManualOpening(editId).then((opening) => {
      if (!active) return
      if (!opening) {
        setError(t('lessons.notFound'))
      } else {
        setName(opening.name)
        setEco(opening.eco)
        setSummary(opening.summary)
        setColor(opening.color)
        setTags(opening.tags ?? [])
        setLines(opening.lines.map((line) => ({ ...line, notesText: line.notes.join('\n') })))
        setActiveLineIndex(0)
        setActivePly(lineSans({ ...opening.lines[0], notesText: opening.lines[0].notes.join('\n') }).length)
      }
      setLoaded(true)
    }).catch((reason: unknown) => {
      console.error(reason)
      if (active) {
        setError(t('openings.manual.loadError'))
        setLoaded(true)
      }
    })
    return () => { active = false }
  }, [editId, t])

  const activeIndex = Math.min(activeLineIndex, lines.length - 1)
  const activeLine = lines[activeIndex]
  const activeSans = useMemo(() => lineSans(activeLine), [activeLine])
  const currentPly = Math.min(activePly, activeSans.length)
  const position = useMemo(() => positionAt(activeSans.slice(0, currentPly)), [activeSans, currentPly])
  const activeLineInvalid = !!activeLine?.pgn.trim() && activeSans.length === 0

  const pushHistory = () => {
    setHistory((h) => [...h.slice(-30), { lines: JSON.parse(JSON.stringify(lines)), activeLineIndex, activePly }])
  }
  const undo = () => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (!last) return h
      setLines(last.lines)
      setActiveLineIndex(last.activeLineIndex)
      setActivePly(last.activePly)
      setError('')
      return h.slice(0, -1)
    })
  }

  const updateLine = (index: number, patch: Partial<LineDraft>) => {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line))
  }

  const selectLine = (index: number) => {
    setActiveLineIndex(index)
    setActivePly(lineSans(lines[index]).length)
  }

  const addMainLine = () => {
    pushHistory()
    const next: LineDraft = { ...blankLine(), kind: 'main', label: `${t('openings.manual.lineN', 'Line')} ${lines.length + 1}` }
    setLines((current) => [...current, next])
    setActiveLineIndex(lines.length)
    setActivePly(0)
    setSheet(null)
  }

  const addBranch = () => {
    pushHistory()
    const prefix = activeSans.slice(0, currentPly)
    const notesText = activeLine.notesText.split('\n').slice(0, currentPly).join('\n')
    const branch: LineDraft = {
      ...blankLine(),
      kind: 'variation',
      label: branchLabelFrom(prefix),
      pgn: toPgn(prefix),
      notesText,
    }
    setLines((current) => [...current, branch])
    setActiveLineIndex(lines.length)
    setActivePly(prefix.length)
    setSheet(null)
  }

  const removeLine = () => {
    if (lines.length <= 1) return
    pushHistory()
    const nextIndex = Math.max(0, activeIndex - 1)
    const next = lines[nextIndex]
    setLines((current) => current.filter((_, index) => index !== activeIndex))
    setActiveLineIndex(nextIndex)
    setActivePly(lineSans(next).length)
  }

  const onMove = (from: string, to: string, promotion?: string) => {
    const game = new Chess(position.fen)
    let move
    try {
      move = game.move({ from, to, promotion })
    } catch {
      return
    }
    if (!move) return
    const nextSans = [...activeSans.slice(0, currentPly), move.san]
    const notes = activeLine.notesText.split('\n').slice(0, currentPly)
    while (notes.length < nextSans.length) notes.push('')
    const nextLine = { pgn: toPgn(nextSans), notesText: notes.join('\n') }

    if (currentPly < activeSans.length) {
      pushHistory()
      const branchName = branchLabelFrom(activeSans.slice(0, currentPly), move.san)
      setLines((current) => [...current, { ...blankLine(), kind: 'variation', label: branchName, ...nextLine }])
      setActiveLineIndex(lines.length)
    } else {
      updateLine(activeIndex, nextLine)
    }
    setActivePly(nextSans.length)
    setError('')
  }

  const save = async (closeAfter = false) => {
    setError('')
    if (!name.trim()) {
      setError(t('openings.manual.nameRequired'))
      return
    }
    setSaving(true)
    try {
      const saved = await saveManualOpening({
        ...(editId ? { id: editId } : {}),
        name,
        eco,
        summary,
        color,
        tags,
        lines: lines.map(({ notesText, ...line }) => ({
          ...line,
          notes: notesText.split('\n'),
        })),
      })
      if (closeAfter) {
        navigate('/openings', { replace: true })
        return
      }
      toast(t('common.saved', 'Saved'), 'success')
      if (!editId) navigate(`/openings/create?id=${encodeURIComponent(saved.id)}`, { replace: true })
      setSaving(false)
    } catch (reason) {
      console.error(reason)
      const key = reason instanceof ManualOpeningError && reason.code === 'invalid-line'
        ? 'openings.manual.invalidLine'
        : 'openings.manual.loadError'
      setError(t(key))
      setSaving(false)
    }
  }

  const SUGGESTED_TAGS = ['Safe','Aggressive','Solid','Sharp','Tactical','Positional','Defensive','Offensive','Gambit','Theory-heavy','Beginner-friendly','Tricky']
  const toggleTag = (tag: string) => setTags((cur) => cur.includes(tag) ? cur.filter(t => t !== tag) : [...cur, tag].slice(0,12))
  const details = (
    <div className="grid gap-4 pb-2">
      {activeLine && (
        <label className="grid gap-1 text-sm font-semibold">
          {t('openings.manual.moves', 'Moves (paste PGN)')}
          <textarea
            className="field min-h-28 w-full font-mono text-sm"
            value={activeLine.pgn}
            placeholder={t('openings.manual.movesHint', 'Paste moves here, e.g. 1. e4 e5 2. Nf3 Nc6 3. Bc4')}
            onChange={(event) => {
              const pgn = event.target.value
              updateLine(activeIndex, { pgn })
              try {
                setActivePly(parseManualLine(pgn).length)
                setError('')
              } catch {
                setActivePly(0)
              }
            }}
          />
          <span className="text-xs font-normal text-fg-3">{t('openings.manual.pasteHint', 'Tip: copy a line from ochess.app and paste it here. You can also play moves on the board.')}</span>
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm font-semibold">
          {t('openings.manual.eco')}
          <input className="field w-full" maxLength={12} placeholder="C50" value={eco} onChange={(event) => setEco(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          {t('lessons.manualLessons.line')}
          <select
            className="field w-full"
            value={activeLine?.kind ?? 'main'}
            onChange={(event) => updateLine(activeIndex, { kind: event.target.value === 'sub-variation' ? 'sub-variation' : event.target.value === 'variation' ? 'variation' : 'main' })}
          >
            <option value="main">{t('lessons.manualLessons.mainLine')}</option>
            <option value="variation">{t('lessons.manualLessons.variation')}</option>
            <option value="sub-variation">{t('openings.manual.subVariation', 'Sub-variation')}</option>
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-sm font-semibold">
        {t('openings.manual.lineLabel')}
        <input className="field w-full" maxLength={100} value={activeLine?.label ?? ''} onChange={(event) => updateLine(activeIndex, { label: event.target.value })} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        {t('openings.manual.summary')}
        <textarea className="field min-h-20 w-full" maxLength={500} value={summary} onChange={(event) => setSummary(event.target.value)} />
      </label>
      <div className="grid gap-2">
        <div className="text-sm font-semibold">{t('openings.manual.tags', 'Tags')}</div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_TAGS.map(tag => (
            <button key={tag} type="button" className={`btn btn-sm !min-h-8 ${tags.includes(tag) ? 'btn-primary' : ''}`} onClick={() => toggleTag(tag)}>{tag}</button>
          ))}
        </div>
        <label className="grid gap-1 text-xs text-fg-3">
          {t('openings.manual.customTags', 'Custom tags (comma separated)')}
          <input className="field w-full" value={tags.filter(t => !SUGGESTED_TAGS.includes(t)).join(', ')} placeholder="e.g. Romantic, Classical" onChange={(e) => {
            const custom = e.target.value.split(',').map(x => x.trim()).filter(Boolean)
            setTags([...tags.filter(t => SUGGESTED_TAGS.includes(t)), ...custom].slice(0,12))
          }} />
        </label>
      </div>
      {activeLine && (
        <label className="grid gap-1 text-sm font-semibold">
          {t('lessons.manualLessons.notes')}
          <textarea
            className="field min-h-24 w-full"
            value={activeLine.notesText}
            placeholder={t('openings.manual.notesHint', 'One note per move (line 1 = after move 1).')}
            onChange={(event) => updateLine(activeIndex, { notesText: event.target.value })}
          />
        </label>
      )}
      {lines.length > 1 && (
        <button type="button" className="btn btn-secondary justify-self-start" onClick={removeLine}>
          {t('common.delete')}
        </button>
      )}
    </div>
  )

  const numbers = lines.map((line, i) => (autoNumber ? chapterNumbers(lines)[i] : (line.chapter?.trim() || String(i + 1))))
  const tree = (
    <div className="grid gap-3 pb-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-fg-2">{t('openings.manual.linesHelp', 'Each line is one move order. Add a new line for a different variation (like ochess.app lines).')}</p>
        <button className={`btn btn-sm shrink-0 ${autoNumber ? 'btn-primary' : ''}`} onClick={() => setAutoNumber(v => !v)}>{autoNumber ? t('openings.manual.autoNumber', 'Auto #') : t('openings.manual.manualNumber', 'Manual #')}</button>
      </div>
      {lines.map((line, index) => {
        const sans = lineSans(line)
        const autoLabel = `${t(line.kind === 'main' ? 'lessons.manualLessons.mainLine' : 'lessons.manualLessons.variation')} ${index + 1}`
        const active = index === activeIndex
        const depth = (numbers[index] || '1').split('.').length - 1
        const num = numbers[index] || String(index + 1)
        return (
          <section key={line.id ?? index} className={`rounded-xl border p-3 ${active ? 'border-accent bg-accent/5' : 'border-line bg-panel-2'}`} style={{ marginLeft: Math.min(depth, 4) * 12 }}>
            <div className="flex items-start gap-2">
              <input
                className={`mt-0.5 w-14 shrink-0 rounded-md border border-line bg-panel px-1.5 py-0.5 text-[10px] font-bold text-center ${line.kind === 'main' ? 'text-accent-mark' : 'text-fg-2'}`}
                value={autoNumber ? num : (line.chapter ?? '')}
                placeholder={num}
                onChange={(e) => { setAutoNumber(false); updateLine(index, { chapter: e.target.value }) }}
                aria-label={t('openings.manual.chapterNumber', 'Chapter number')}
              />
              <div className="min-w-0 flex-1">
                <input
                  className="w-full bg-transparent font-bold text-fg outline-none placeholder:text-fg-3"
                  value={line.label}
                  placeholder={autoLabel}
                  onChange={(e) => updateLine(index, { label: e.target.value })}
                  onFocus={() => { if (!active) selectLine(index) }}
                />
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-fg-3">
                  <select className="rounded-full border border-line bg-panel px-2 py-0.5 text-[11px] font-semibold text-fg-2" value={line.kind} onChange={(e) => updateLine(index, { kind: e.target.value as any })}>
                    <option value="main">{t('lessons.manualLessons.mainLine')}</option>
                    <option value="variation">{t('lessons.manualLessons.variation')}</option>
                    <option value="sub-variation">{t('openings.manual.subVariation', 'Sub-variation')}</option>
                  </select>
                  <select className="rounded-full border border-line bg-panel px-2 py-0.5 text-[11px] font-semibold text-fg-2" value={line.frequency ?? ''} onChange={(e) => updateLine(index, { frequency: (e.target.value === 'common' || e.target.value === 'rare') ? e.target.value : undefined })}>
                    <option value="">{t('openings.manual.frequencyNormal', 'Normal')}</option>
                    <option value="common">{t('openings.manual.common', 'Common')}</option>
                    <option value="rare">{t('openings.manual.rare', 'Rare')}</option>
                  </select>
                  <span>{sans.length} {t('common.moves', 'moves')}</span>
                  <span className="text-fg-3">{t('openings.manual.branchAt', 'branch')}: {num}</span>
                </div>
              </div>
              {active && <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent-mark">{t('common.active', 'Active')}</span>}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button className="btn btn-ghost btn-sm !min-h-8" onClick={() => { selectLine(index); setActivePly(0); setSheet(null) }}>{t('common.open', 'Open')}</button>
              <button className="btn btn-ghost btn-sm !min-h-8" onClick={() => { selectLine(index); setSheet(null) }}>{t('common.edit', 'Edit')}</button>
              <button className="btn btn-ghost btn-sm !min-h-8" onClick={() => { selectLine(index); setActivePly(sans.length); setSheet(null) }}>{t('openings.manual.end', 'End')}</button>
            </div>
            {!sans.length && <p className="mt-2 text-sm text-fg-3">{t('openings.manual.emptyLine', 'No moves yet. Play on the board or paste PGN.')}</p>}
          </section>
        )
      })}
    </div>
  )

  if (!loaded) return <div className="p-4 text-sm text-fg-2">{t('common.loading')}</div>

  return (
    <BoardShell
      title={t(editId ? 'lessons.manualLessons.edit' : 'openings.manual.buildTitle')}
      back="/openings"
      headerRight={<MenuButton label={t('openings.manual.openingDetails')} onClick={() => setSheet('details')} />}
      stripClassName=""
      strip={
        <div className="grid gap-1.5 px-2 py-1">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <label className="grid min-w-0 gap-1 text-[11px] font-semibold text-fg-3">
              {t('openings.manual.openingName')}
              <input className="field min-h-9 min-w-0 w-full px-2 text-sm" maxLength={120} placeholder={t('openings.manual.namePlaceholder', 'e.g. Italian Game')} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="grid min-w-0 gap-1 text-[11px] font-semibold text-fg-3">
              {t('openings.manual.sideToTrain')}
              <select className="field min-h-9 min-w-0 w-full px-2 text-sm" value={color} onChange={(event) => setColor(event.target.value === 'b' ? 'b' : 'w')}>
                <option value="w">{t('common.white')}</option>
                <option value="b">{t('common.black')}</option>
              </select>
            </label>
          </div>
          {error && <p className="rounded-lg border border-danger/40 bg-danger/5 px-2 py-1 text-xs text-danger" role="alert">{error}</p>}
        </div>
      }
      board={
        <Board
          fen={position.fen}
          orientation={color === 'w' ? 'white' : 'black'}
          lastMove={position.lastMove}
          movable="both"
          onMove={onMove}
        />
      }
      context={
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto px-2 py-1">
          <button className="btn btn-ghost btn-sm !min-h-8 shrink-0 px-2" onClick={undo} disabled={history.length === 0} aria-label={t('common.undo', 'Undo')}>
            ↶ {t('common.undo', 'Undo')}
          </button>
          <button className="btn btn-ghost btn-sm !min-h-8 shrink-0 px-2" onClick={() => setSheet('tree')}>
            {t('openings.manual.openingTree', 'Lines')}
          </button>
          <button className="btn btn-ghost btn-sm !min-h-8 shrink-0" aria-pressed={currentPly === 0} onClick={() => setActivePly(0)}>{t('common.start')}</button>
          {activeSans.map((san, index) => (
            <button
              key={`${activeLine?.id ?? activeIndex}-${index}`}
              className={`btn btn-ghost btn-sm !min-h-8 shrink-0 ${currentPly === index + 1 ? '!bg-accent/15 !text-accent-mark' : ''}`}
              aria-pressed={currentPly === index + 1}
              onClick={() => setActivePly(index + 1)}
            >
              {moveLabel(san, index)}
            </button>
          ))}
          {!activeSans.length && <span className="shrink-0 text-xs text-fg-3 px-1">{t('openings.manual.boardHint', 'Play moves or paste PGN')}</span>}
          {activeLineInvalid && <span role="alert" className="shrink-0 text-xs text-danger">{t('openings.manual.invalidLine')}</span>}
        </div>
      }
      actions={
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-secondary !min-w-0" onClick={() => setSheet('details')}>
            {t('openings.manual.pasteMoves', 'Paste moves')}
          </button>
          <button type="button" className="btn btn-secondary !min-w-0" onClick={addBranch}>
            {t('openings.manual.branchHere', 'Branch here')}
          </button>
          <button type="button" className="btn btn-secondary !min-w-0" onClick={addMainLine}>
            {t('openings.manual.newMainLine', '+ New line')}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-secondary !min-w-0" disabled={saving} onClick={() => void save(false)}>
              {t('common.save', 'Save')}
            </button>
            <button type="button" className="btn btn-primary !min-w-0" disabled={saving} onClick={() => void save(true)}>
              {saving ? t('common.loading') : t('common.done', 'Done')}
            </button>
          </div>
        </div>
      }
      sheet={sheet ? {
        title: t(sheet === 'tree' ? 'openings.manual.openingTree' : 'openings.manual.openingDetails'),
        content: sheet === 'tree' ? tree : details,
      } : null}
      onSheetClose={() => setSheet(null)}
    />
  )
}
