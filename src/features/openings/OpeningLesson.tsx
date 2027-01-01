import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardShell, useSheet } from '../../ui/BoardShell'
import type { CoachMode } from '../../chess/coachExplain'
import { loadCatalog, loadPack, localized, type OpeningPack, type PackEntry, type TreeNode, type LocalizedText } from './packCatalog'
import { useSettings } from '../../settings'

import { play, playMoveSound } from '../../chess/sounds'
import { uciArrow } from '../../board/shapes'
import { recordSrsResult } from '../../srs/scheduler'
import type { SrsKind } from '../../db/db'
import { loadMiddlegame, puzzlesForOpening, type MiddlegamePuzzle } from './middlegameData'

type Mode = 'learn' | 'practice'

interface Step {
  san: string
  uci: string
  fenAfter: string
  fenBefore: string
  color: 'w' | 'b'
  comment?: string
}

interface TreeChoice {
  key: string
  path: TreeNode[]
  trap: boolean
  sidelines: TreeNode[][]
  subVariations: TreeNode[][]
}

function mainPath(nodes: TreeNode[]): TreeNode[] {
  const path: TreeNode[] = []
  let cur: TreeNode | undefined = nodes[0]
  while (cur) {
    path.push(cur)
    cur = cur.children?.[0]
  }
  return path
}

function collectAllVariations(nodes: TreeNode[]): TreeNode[][] {
  // Collect all sub-variations at all depths
  const result: TreeNode[][] = []
  function visit(nodes: TreeNode[], prefix: TreeNode[]) {
    if (nodes.length > 0) {
      result.push([...prefix, ...nodes])
    }
    for (const node of nodes) {
      visit(node.children ?? [], [...prefix, node])
    }
  }
  for (const node of nodes) {
    visit([node], [node])
  }
  return result
}

function treeChoices(nodes: TreeNode[], trapMoves: Set<string>): TreeChoice[] {
  const choices = new Map<string, TreeChoice>()
  const visit = (siblings: TreeNode[], prefix: TreeNode[]) => {
    siblings.forEach((node, index) => {
      const path = [...prefix, node, ...mainPath(node.children ?? [])]
      if (index > 0) {
        const key = path.map((move) => move.san).join(' ')
        const sidelines: TreeNode[][] = []
        const subVariations: TreeNode[][] = collectAllVariations(node.children ?? [])
        choices.set(key, { key, path, trap: path.some((move) => trapMoves.has(move.san)), sidelines, subVariations })
      }
      visit(node.children ?? [], [...prefix, node])
    })
  }
  visit(nodes, [])
  return [...choices.values()]
}

function flattenLine(path: TreeNode[], lang: string): { san: string; comment?: string }[] {
  return path.map((node) => {
    const raw = node.comment as LocalizedText | undefined
    const comment = raw ? ((raw as Record<string, string | undefined>)[lang] || raw.en || undefined) : undefined
    return { san: node.san, comment }
  })
}

function buildSteps(startFen: string, moves: { san: string; comment?: string }[]): Step[] {
  const game = new Chess(startFen === 'start' || !startFen ? undefined : startFen)
  const steps: Step[] = []
  for (const mv of moves) {
    const fenBefore = game.fen()
    const color = game.turn()
    const m = game.move(mv.san)
    if (!m) break
    steps.push({
      san: m.san,
      uci: m.from + m.to + (m.promotion ?? ''),
      fenAfter: game.fen(),
      fenBefore,
      color,
      comment: mv.comment,
    })
  }
  return steps
}

function sameMove(uci: string, step: Step) {
  return uci === step.uci || uci.slice(0, 4) === step.uci.slice(0, 4)
}

function VirtualTreeChoices({
  choices,
  selectedKey,
  onSelect,
}: {
  choices: TreeChoice[]
  selectedKey: string | null
  onSelect: (choice: TreeChoice) => void
}) {
  const rowHeight = 44
  const viewportHeight = 264
  const first = 0
  const visible = Math.ceil(viewportHeight / rowHeight) + 2
  return (
    <div
      className="max-h-[264px] overflow-y-auto"
      style={{ height: viewportHeight }}
      role="list"
      aria-label="Opening variations"
    >
      <div style={{ height: choices.length * rowHeight, position: 'relative' }}>
        {choices.slice(first, first + visible).map((choice, offset) => {
          const index = first + offset
          return (
            <button
              key={choice.key}
              role="listitem"
              className={`absolute left-0 flex w-full items-center gap-2 truncate px-2 text-left text-sm ${selectedKey === choice.key ? 'text-accent-mark' : 'text-fg-2'}`}
              style={{ height: rowHeight, top: index * rowHeight }}
              onClick={() => onSelect(choice)}
            >
              {choice.trap && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--warn)]" aria-label="Trap line" />}
              <span className="truncate">{choice.path[0]?.san} · {choice.path.length} moves</span>
              {choice.sidelines.length > 0 && (
                <span className="text-[10px] ml-2 text-fg-3 fade-in">Sidelines ({choice.sidelines.length})</span>
              )}
              {choice.subVariations.length > 0 && (
                <span className="text-[10px] ml-2 text-fg-3 fade-in">Sub-variations ({choice.subVariations.length})</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function CourseSession({
  entry,
  pack,
  mode: initialMode,
  chapter: initialChapter = 0,
  initialLine,
  relatedPuzzles,
  back = '/openings?tab=library',
}: {
  entry: Pick<PackEntry, 'id' | 'name' | 'eco' | 'color' | 'family'> & {
    tracking?: { kind: SrsKind; refId: string; openingId?: string }
  }
  pack: Pick<OpeningPack, 'summary' | 'chapters'> & Partial<Pick<OpeningPack, 'traps'>>
  mode?: Mode
  chapter?: number
  initialLine?: string[]
  relatedPuzzles: MiddlegamePuzzle[]
  back?: string
}) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [mode, setMode] = useState<Mode>(initialMode ?? 'learn')
  const [chapterIdx, setChapterIdx] = useState(initialChapter)
  const [stepIdx, setStepIdx] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [coachMode, setCoachMode] = useState<CoachMode>('simple')
  const [selectedPath, setSelectedPath] = useState<TreeNode[] | null>(null)
  const [treeSelected, setTreeSelected] = useState(false)
  const sheetApi = useSheet()
  const recorded = useRef(false)
  const timer = useRef<number | null>(null)

  const chapters = pack.chapters ?? []
  const chapter = chapters[chapterIdx]
  const recordResult = useCallback(
    (ref: string, correct: boolean) => recordSrsResult(
      entry.tracking?.kind ?? 'opening',
      `${entry.tracking?.refId ?? entry.id}:${ref}`,
      correct,
      Date.now(),
      { openingId: entry.tracking?.openingId ?? entry.id },
    ),
    [entry.id, entry.tracking],
  )
  const line = useMemo(
    () => initialLine?.length && !treeSelected
      ? initialLine.map((san) => ({ san }))
      : flattenLine(selectedPath ?? mainPath(chapter?.tree ?? []), lang),
    [chapter, lang, selectedPath, initialLine, treeSelected],
  )
  const steps = useMemo(() => buildSteps('start', line), [line])

  const practiceSide = entry.color ?? 'w'
  const step = steps[stepIdx]
  const prevStep = steps[stepIdx - 1]

  const clearTimer = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null } }

  useEffect(() => () => clearTimer(), [])
  useEffect(() => { recorded.current=false; setStepIdx(0); setWrong(null); setDone(false); clearTimer() }, [chapterIdx, mode, selectedPath, treeSelected])

  // auto-play opponent moves at the start / after user's correct move
  useEffect(() => {
    clearTimer()
    if (done || !step) return
    const isOpponentTurn = step.color !== practiceSide
    if (!isOpponentTurn) return
    // in learn mode, show opponent move after a short pause; in practice, also auto-play
    const delay = mode === 'learn' ? 650 : 450
    timer.current = window.setTimeout(() => {
      const g = new Chess(step.fenBefore)
      const m = g.move(step.san)
      if (m) playMoveSound(m)
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct'); if(!recorded.current){recorded.current=true; void recordResult(`${chapterIdx}`, true).catch(()=>{})} }
      else setStepIdx((i) => i + 1)
    }, delay)
    return clearTimer
  }, [stepIdx, mode, done, steps, step, practiceSide, recordResult, chapterIdx])

  const fen = done && step ? step.fenAfter : step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen())
  const lastMove = done && step ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] as [string, string] : prevStep ? [prevStep.uci.slice(0, 2), prevStep.uci.slice(2, 4)] as [string, string] : null

  const isUserTurn = !!step && step.color === practiceSide && !done
  const showArrow = mode === 'learn' && !!step && !done

  const shapes = useMemo(() => {
    if (!showArrow || !step) return []
    return [uciArrow(step.uci, 'green')]
  }, [showArrow, step])

  // spotlight removed

  const onMove = useCallback((from: string, to: string, promotion?: string) => {
    if (!step || !isUserTurn) return
    const uci = from + to + (promotion ?? '')
    const g = new Chess(step.fenBefore)
    let m
    try { m = g.move({ from, to, promotion }) } catch { return }
    if (!m) return

    if (sameMove(uci, step)) {
      playMoveSound(m)
      setWrong(null)
      void recordResult(`${chapterIdx}:${stepIdx}:${step.uci}`, true).catch(() => {})
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct'); if(!recorded.current){recorded.current=true; void recordResult(`${chapterIdx}`, true).catch(()=>{})} }
      else setStepIdx((i) => i + 1)
      return
    }

    // allow insignificant transposition? keep strict but friendly
    play('wrong')
    if (mode === 'practice' || entry.tracking?.kind === 'lesson') void recordResult(`${chapterIdx}:${stepIdx}:${step.uci}`, false).catch(() => {})
    setWrong(mode === 'practice' ? t('lessons.wrongMove', 'Not the right move. Try again.') : t('lessons.tryAgain', 'Try the move shown by the arrow.'))
  }, [step, isUserTurn, stepIdx, steps.length, mode, t, recordResult, chapterIdx, entry.tracking?.kind])

  const restart = () => { clearTimer(); setStepIdx(0); setWrong(null); setDone(false) }

  const prompt = done
    ? t('lessons.completed', 'Lesson complete!')
    : !step
      ? (steps.length === 0 ? t('common.noResults', 'No moves in this lesson.') : t('common.loading', 'Loading...'))
      : isUserTurn
        ? (mode === 'learn'
            ? (step.comment || t('openings.playMovePrompt', 'Play the move shown.'))
            : t('lessons.findMove', 'Find the best move.'))
        : (mode === 'learn'
            ? (step.comment || t('openings.opponentMove', 'Opponent plays...'))
            : t('lessons.opponentMove', 'Opponent plays...'))

  const planText = localized(chapter?.plan, lang)
  const playVsBotHref = `/play?fen=${encodeURIComponent(fen)}`
  const actions = (
    <div className="grid gap-2">
      <div className="grid grid-cols-3 gap-2">
        <button className={`btn !min-w-0 ${mode === 'learn' ? 'ring-2 ring-accent' : ''}`} onClick={() => setMode('learn')}>{t('lessons.lesson', 'Learn')}</button>
        <button className={`btn !min-w-0 ${mode === 'practice' ? 'ring-2 ring-accent' : ''}`} onClick={() => setMode('practice')}>{t('lessons.practiceLabel', 'Practice')}</button>
        <button className="btn !min-w-0" onClick={restart}>{t('common.reset', 'Reset')}</button>
      </div>
      <Link className="btn btn-secondary w-full" to={playVsBotHref}>{t('openings.practiceVsBot', 'Play vs bot from this position')}</Link>
      {done && chapterIdx < chapters.length - 1 && (
        <button className="btn btn-primary w-full" onClick={() => { setChapterIdx((i) => i + 1) }}>{t('review.next', 'Next')}</button>
      )}
      {done && chapterIdx === chapters.length - 1 && relatedPuzzles.length > 0 && (
        <button
          className="btn btn-primary w-full"
          onClick={() => sheetApi.open(t('openings.continueMiddlegame', 'Continue with middlegame'), (
            <div className="grid gap-2">
              {relatedPuzzles.map((puzzle, index) => (
                <Link key={puzzle.id} to={`/middlegame/${puzzle.id}`} className="row-link rounded-lg border border-line bg-panel px-3 py-2">
                  <span className="block text-sm font-semibold">{index + 1}. {puzzle.themes.slice(0, 2).join(' · ') || t('curriculum.kind.middlegame', 'Middlegame')}</span>
                  <span className="text-xs text-fg-3">{puzzle.rating} · {puzzle.opening}</span>
                </Link>
              ))}
            </div>
          ))}
        >
          {t('openings.continueMiddlegame', 'Continue with middlegame')} · {relatedPuzzles.length}
        </button>
      )}
    </div>
  )

  const roots = chapter?.tree ?? []
  const trapSans = new Set((pack.traps ?? []).map((trap) => trap.move))
  const choices = treeChoices(roots, trapSans)
  const selectedKey = selectedPath?.map((node) => node.san).join(' ') ?? null
  const sidelines = choices.filter((choice) => !choice.trap)
  const trapChoices = choices.filter((choice) => choice.trap)
  const choosePath = (path: TreeNode[] | null) => {
    setSelectedPath(path)
    setTreeSelected(true)
    setMode('learn')
    setStepIdx(0)
    setWrong(null)
    setDone(false)
    sheetApi.close()
  }
  const treeContent = (
    <div className="grid gap-4">
      {planText && (
        <section className="rounded-xl border border-line bg-panel-2 p-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-fg-3">{t('openings.plan', 'Plan')}</h3>
          <p className="mt-1 text-sm text-fg-2">{planText}</p>
        </section>
      )}
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Main Line</div>
        <button className={`btn w-full justify-start ${treeSelected && selectedPath === null ? 'ring-2 ring-accent' : ''}`} onClick={() => choosePath(null)}>Main line · {mainPath(roots).length} moves</button>
      </div>
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Sidelines</div>
        {sidelines.length ? <VirtualTreeChoices choices={sidelines} selectedKey={selectedKey} onSelect={(choice) => choosePath(choice.path)} /> : <p className="text-sm text-fg-3">No sidelines in this chapter.</p>}
      </div>
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Traps</div>
        {trapChoices.length ? <VirtualTreeChoices choices={trapChoices} selectedKey={selectedKey} onSelect={(choice) => choosePath(choice.path)} /> : <p className="text-sm text-fg-3">No trap branches in this chapter.</p>}
      </div>
      {chapters.length > 1 && (
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Chapters</div>
          <div className="grid grid-cols-2 gap-2">
            {chapters.map((c, i) => (
              <button key={c.id} className={`btn ${i === chapterIdx ? 'ring-2 ring-accent' : ''}`} onClick={() => { setChapterIdx(i); setSelectedPath(null); setTreeSelected(true); sheetApi.close() }}>{c.title}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  const synced = fen === (done && step ? step.fenAfter : step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen()))
    && stepIdx >= 0
    && stepIdx <= steps.length
    && practiceSide === entry.color
    && (!step || typeof step.uci === 'string')
    && (!showArrow || (shapes.length === 1 && shapes[0].orig === step?.uci.slice(0, 2) && shapes[0].dest === step?.uci.slice(2, 4)))
    && (!lastMove || (!!prevStep || done) && lastMove[0].length === 2 && lastMove[1].length === 2)
  const context = (
    <div className="flex items-center gap-2">
      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-raise-2">
        <div className="h-full rounded-full bg-accent-mark transition-[width] duration-150" style={{ width: `${steps.length ? (Math.min(stepIdx, steps.length) / steps.length) * 100 : 0}%` }} />
      </div>
      <span className="shrink-0 text-xs text-fg-3">{Math.min(stepIdx + 1, steps.length)}/{steps.length}</span>
      <button className="btn btn-sm shrink-0" onClick={() => sheetApi.open('Lines / Tree', treeContent)}>Lines / Tree</button>
    </div>
  )

  return (
    <BoardShell
      title={entry.name}
      back={back}
      coach={{
        text: wrong ?? prompt,
        mood: wrong ? 'alert' : done ? 'celebrate' : 'neutral',
        mode: coachMode,
        onModeChange: setCoachMode,
        hideAvatar: true,
      }}
      board={
        synced
          ? <Board
              fen={fen}
              orientation={practiceSide}
              lastMove={lastMove}
              movable={isUserTurn ? (practiceSide === 'w' ? 'white' : 'black') : 'none'}
              onMove={onMove}
              shapes={shapes}
            />
          : <div className="aspect-square w-full rounded-xl bg-panel-2" />
      }
      context={context}
      actions={actions}
      sheet={sheetApi.sheet}
      onSheetClose={sheetApi.close}
    />
  )
}

export default function OpeningLesson() {
  const { packId } = useParams<{ packId: string }>()
  const [sp] = useSearchParams()
  const { t } = useTranslation()
  const [entry, setEntry] = useState<PackEntry | null>(null)
  const [pack, setPack] = useState<OpeningPack | null>(null)
  const [relatedPuzzles, setRelatedPuzzles] = useState<MiddlegamePuzzle[]>([])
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

  useEffect(() => {
    if (!entry) return
    let on = true
    loadMiddlegame().then((puzzles) => {
      if (on) setRelatedPuzzles(puzzlesForOpening(puzzles, entry.family))
    })
    return () => { on = false }
  }, [entry])

  if (error) return <div className="p-4 text-sm text-fg-2">{error}</div>
  if (!entry || !pack) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>

  const mode = sp.get('mode') === 'practice' ? 'practice' : 'learn'
  const chapter = Math.max(0, parseInt(sp.get('chapter') || '0', 10) || 0)
  const initialLine = sp.get('line')?.split(/\s+/).filter(Boolean)
  return <CourseSession entry={entry} pack={pack} mode={mode} chapter={chapter} initialLine={initialLine} relatedPuzzles={relatedPuzzles} back="/openings?tab=library" />
}