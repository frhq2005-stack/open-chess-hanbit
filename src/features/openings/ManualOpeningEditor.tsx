import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardShell } from '../../ui/BoardShell'
import { ManualOpeningError, getManualOpening, parseManualLine, saveManualOpening, type ManualOpeningDraft } from './manualOpenings'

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

export default function ManualOpeningEditor() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const editId = search.get('id')
  const [name, setName] = useState('')
  const [eco, setEco] = useState('')
  const [summary, setSummary] = useState('')
  const [color, setColor] = useState<'w' | 'b'>('w')
  const [lines, setLines] = useState<LineDraft[]>([blankLine()])
  const [activeLineIndex, setActiveLineIndex] = useState(0)
  const [activePly, setActivePly] = useState(0)
  const [sheet, setSheet] = useState<EditorSheet>(null)
  const [loaded, setLoaded] = useState(!editId)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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

  const updateLine = (index: number, patch: Partial<LineDraft>) => {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line))
  }

  const selectLine = (index: number) => {
    setActiveLineIndex(index)
    setActivePly(lineSans(lines[index]).length)
  }

  const addMainLine = () => {
    setLines((current) => [...current, blankLine()])
    setActiveLineIndex(lines.length)
    setActivePly(0)
  }

  const addBranch = () => {
    const prefix = activeSans.slice(0, currentPly)
    const notesText = activeLine.notesText.split('\n').slice(0, currentPly).join('\n')
    const branch: LineDraft = {
      ...blankLine(),
      kind: 'variation',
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
      setLines((current) => [...current, { ...blankLine(), kind: 'variation', ...nextLine }])
      setActiveLineIndex(lines.length)
    } else {
      updateLine(activeIndex, nextLine)
    }
    setActivePly(nextSans.length)
    setError('')
  }

  const save = async () => {
    setError('')
    if (!name.trim()) {
      setError(t('openings.manual.nameRequired'))
      return
    }
    setSaving(true)
    try {
      await saveManualOpening({
        ...(editId ? { id: editId } : {}),
        name,
        eco,
        summary,
        color,
        lines: lines.map(({ notesText, ...line }) => ({
          ...line,
          notes: notesText.split('\n'),
        })),
      })
      navigate('/openings', { replace: true })
    } catch (reason) {
      console.error(reason)
      const key = reason instanceof ManualOpeningError && reason.code === 'invalid-line'
        ? 'openings.manual.invalidLine'
        : 'openings.manual.loadError'
      setError(t(key))
      setSaving(false)
    }
  }

  const details = (
    <div className="grid gap-4 pb-2">
      <label className="grid gap-1 text-sm font-semibold">
        {t('openings.manual.eco')}
        <input className="input w-full" maxLength={12} value={eco} onChange={(event) => setEco(event.target.value)} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        {t('openings.manual.summary')}
        <textarea className="input min-h-20 w-full" maxLength={500} value={summary} onChange={(event) => setSummary(event.target.value)} />
      </label>
      {activeLine && (
        <>
          <label className="grid gap-1 text-sm font-semibold">
            {t('lessons.manualLessons.line')}
            <select
              className="input w-full"
              value={activeLine.kind}
              onChange={(event) => updateLine(activeIndex, { kind: event.target.value === 'variation' ? 'variation' : 'main' })}
            >
              <option value="main">{t('lessons.manualLessons.mainLine')}</option>
              <option value="variation">{t('lessons.manualLessons.variation')}</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t('openings.manual.lineLabel')}
            <input className="input w-full" maxLength={100} value={activeLine.label} onChange={(event) => updateLine(activeIndex, { label: event.target.value })} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t('lessons.manualLessons.notes')}
            <textarea
              className="input min-h-24 w-full"
              value={activeLine.notesText}
              placeholder={t('openings.manual.notesHint')}
              onChange={(event) => updateLine(activeIndex, { notesText: event.target.value })}
            />
          </label>
          <details className="rounded-lg border border-line p-3">
            <summary className="font-semibold">{t('openings.manual.importPgn')}</summary>
            <label className="mt-3 grid gap-1 text-sm font-semibold">
              {t('openings.manual.moves')}
              <textarea
                className="input min-h-24 w-full font-mono text-sm"
                value={activeLine.pgn}
                placeholder={t('openings.manual.movesHint')}
                onChange={(event) => {
                  const pgn = event.target.value
                  updateLine(activeIndex, { pgn })
                  try {
                    setActivePly(parseManualLine(pgn).length)
                  } catch {
                    setActivePly(0)
                  }
                }}
              />
            </label>
          </details>
          {lines.length > 1 && (
            <button type="button" className="btn btn-ghost justify-self-start" onClick={removeLine}>
              {t('common.delete')}
            </button>
          )}
        </>
      )}
    </div>
  )

  const tree = (
    <div className="grid gap-3 pb-2">
      {lines.map((line, index) => {
        const sans = lineSans(line)
        const label = line.label.trim() || `${t(line.kind === 'main' ? 'lessons.manualLessons.mainLine' : 'lessons.manualLessons.variation')} ${index + 1}`
        return (
          <section key={line.id ?? index} className="rounded-lg border border-line p-3">
            <button
              className="w-full text-left font-bold"
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => { selectLine(index); setSheet(null) }}
            >
              {label}
            </button>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button className="btn btn-ghost btn-sm" onClick={() => { selectLine(index); setActivePly(0); setSheet(null) }}>{t('common.start')}</button>
              {sans.map((san, ply) => (
                <button
                  key={`${line.id ?? index}-${ply}`}
                  className="btn btn-ghost btn-sm"
                  onClick={() => { selectLine(index); setActivePly(ply + 1); setSheet(null) }}
                >
                  {moveLabel(san, ply)}
                </button>
              ))}
            </div>
            {!sans.length && <p className="mt-2 text-sm text-fg-3">{t('openings.manual.emptyLine')}</p>}
          </section>
        )
      })}
      <p className="text-xs text-fg-3">{t('openings.manual.boardHint')}</p>
    </div>
  )

  if (!loaded) return <div className="p-4 text-sm text-fg-2">{t('common.loading')}</div>

  return (
    <BoardShell
      title={t(editId ? 'lessons.manualLessons.edit' : 'openings.manual.buildTitle')}
      back="/openings"
      stripClassName="board-shell__strip--stable"
      strip={
        <div className="grid grid-cols-2 items-end gap-2 py-1">
          <label className="col-span-2 grid min-w-0 gap-1 text-xs font-semibold">
            {t('openings.manual.openingName')}
            <input className="input min-w-0 w-full" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold">
            {t('openings.manual.sideToTrain')}
            <select className="input min-w-0 w-full" value={color} onChange={(event) => setColor(event.target.value === 'b' ? 'b' : 'w')}>
              <option value="w">{t('common.white')}</option>
              <option value="b">{t('common.black')}</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold">
            {t('openings.manual.activeLine')}
            <select
              className="input min-w-0 w-full"
              value={activeIndex}
              onChange={(event) => selectLine(Number(event.target.value))}
            >
              {lines.map((line, index) => (
                <option key={line.id ?? index} value={index}>
                  {line.label.trim() || `${t(line.kind === 'main' ? 'lessons.manualLessons.mainLine' : 'lessons.manualLessons.variation')} ${index + 1}`}
                </option>
              ))}
            </select>
          </label>
          {error && <p className="col-span-2 rounded-lg border border-danger/40 bg-danger/5 px-2 py-1 text-xs text-danger" role="alert">{error}</p>}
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
          <span className="shrink-0 text-xs font-semibold text-fg-3">{t('openings.manual.moveTree')}:</span>
          <button className="btn btn-ghost btn-sm shrink-0" aria-pressed={currentPly === 0} onClick={() => setActivePly(0)}>{t('common.start')}</button>
          {activeSans.map((san, index) => (
            <button
              key={`${activeLine?.id ?? activeIndex}-${index}`}
              className="btn btn-ghost btn-sm shrink-0"
              aria-pressed={currentPly === index + 1}
              onClick={() => setActivePly(index + 1)}
            >
              {moveLabel(san, index)}
            </button>
          ))}
          {activeLineInvalid && <span role="alert" className="shrink-0 text-xs text-danger">{t('openings.manual.invalidLine')}</span>}
        </div>
      }
      actions={
        <div className="grid gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-secondary !min-w-0 px-2 text-sm" onClick={addMainLine}>
              {t('openings.manual.newMainLine')}
            </button>
            <button type="button" className="btn btn-secondary !min-w-0 px-2 text-sm" onClick={addBranch}>
              {t('openings.manual.branchHere')}
            </button>
            <button type="button" className="btn btn-secondary !min-w-0 px-2 text-sm" onClick={() => setSheet('tree')}>
              {t('openings.manual.openingTree')}
            </button>
            <button type="button" className="btn btn-secondary !min-w-0 px-2 text-sm" onClick={() => setSheet('details')}>
              {t('openings.manual.openingDetails')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn !min-w-0 px-2 text-sm" disabled={currentPly === 0} onClick={() => setActivePly(0)}>
              {t('openings.manual.startPosition')}
            </button>
            <button type="button" className="btn btn-primary !min-w-0 px-2 text-sm" disabled={saving} onClick={() => void save()}>
              {saving ? t('common.loading') : t('common.save')}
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
