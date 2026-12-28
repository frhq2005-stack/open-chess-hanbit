import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardShell, useSheet } from '../../ui/BoardShell'
import { loadCatalog, loadPack, type OpeningPack, type PackEntry, type TreeNode, type LocalizedText } from './packCatalog'
import { useSettings } from '../../settings'

import { play, playMoveSound } from '../../chess/sounds'
import { uciArrow } from '../../board/shapes'
import { recordSrsResult } from '../../srs/scheduler'

type Mode = 'learn' | 'practice'

interface Step {
  san: string
  uci: string
  fenAfter: string
  fenBefore: string
  color: 'w' | 'b'
  comment?: string
}

function flattenLine(nodes: TreeNode[], lang: string): { san: string; comment?: string }[] {
  const out: { san: string; comment?: string }[] = []
  let cur: TreeNode | undefined = nodes[0]
  while (cur) {
    const raw = cur.comment as LocalizedText | undefined
    const comment = raw ? ((raw as Record<string, string | undefined>)[lang] || raw.en || undefined) : undefined
    out.push({ san: cur.san, comment })
    cur = cur.children?.[0]
  }
  return out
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

function MascotBubble({ text, label }: { text: string; label: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-panel p-3 shadow-sm">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-xl text-bg" aria-hidden>♞</div>
      <div className="min-w-0">
        <div className="text-[11px] font-bold uppercase tracking-wide text-accent-mark">{label}</div>
        <p className="mt-0.5 text-[15px] font-medium leading-snug text-fg">{text}</p>
      </div>
    </div>
  )
}

export function CourseSession({
  entry,
  pack,
  mode: initialMode,
  chapter: initialChapter = 0,
  back = '/openings?tab=library',
}: {
  entry: Pick<PackEntry, 'id' | 'name' | 'eco' | 'color' | 'family'>
  pack: Pick<OpeningPack, 'summary' | 'chapters'> & Partial<Pick<OpeningPack, 'traps'>>
  mode?: Mode
  chapter?: number
  back?: string
}) {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.lang)
  const [mode, setMode] = useState<Mode>(initialMode ?? 'learn')
  const [chapterIdx, setChapterIdx] = useState(initialChapter)
  const [stepIdx, setStepIdx] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null)
  const sheetApi = useSheet()
  const recorded = useRef(false)
  const timer = useRef<number | null>(null)

  const chapters = pack.chapters ?? []
  const chapter = chapters[chapterIdx]
  const line = useMemo(() => flattenLine(selectedNode ? [selectedNode] : chapter?.tree ?? [], lang), [chapter, lang, selectedNode])
  const steps = useMemo(() => buildSteps('start', line), [line])

  const practiceSide = entry.color ?? 'w'
  const step = steps[stepIdx]
  const prevStep = steps[stepIdx - 1]

  const clearTimer = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null } }

  useEffect(() => () => clearTimer(), [])
  useEffect(() => { recorded.current=false; setStepIdx(0); setWrong(null); setDone(false); clearTimer() }, [chapterIdx, mode, selectedNode])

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
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct'); if(!recorded.current){recorded.current=true; void recordSrsResult('opening', `${entry?.id ?? 'opening'}:${chapterIdx}`, true).catch(()=>{})} }
      else setStepIdx((i) => i + 1)
    }, delay)
    return clearTimer
  }, [stepIdx, mode, done, steps, step, practiceSide])

  const fen = done && step ? step.fenAfter : step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen())
  const lastMove = done && step ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] as [string, string] : prevStep ? [prevStep.uci.slice(0, 2), prevStep.uci.slice(2, 4)] as [string, string] : null

  const isUserTurn = !!step && step.color === practiceSide && !done
  const showArrow = mode === 'learn' && !!step && !done

  const shapes = useMemo(() => {
    if (!showArrow || !step) return []
    return [uciArrow(step.uci, 'green')]
  }, [showArrow, step])

  const [spotlightOff, setSpotlightOff] = useState(false)
  useEffect(() => { setSpotlightOff(false) }, [stepIdx, chapterIdx, mode])
  const spotlightSquares = !spotlightOff && mode === 'learn' && step ? [step.uci.slice(0, 2), step.uci.slice(2, 4)] : null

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
      void recordSrsResult('opening', `${entry?.id ?? 'opening'}:${chapterIdx}:${stepIdx}:${step.uci}`, true).catch(() => {})
      if (stepIdx + 1 >= steps.length) { setDone(true); play('correct'); if(!recorded.current){recorded.current=true; void recordSrsResult('opening', `${entry?.id ?? 'opening'}:${chapterIdx}`, true).catch(()=>{})} }
      else setStepIdx((i) => i + 1)
      return
    }

    // allow insignificant transposition? keep strict but friendly
    play('wrong')
    if (mode === 'practice') void recordSrsResult('opening', `${entry?.id ?? 'opening'}:${chapterIdx}:${stepIdx}:${step.uci}`, false, Date.now(), { openingId: entry?.id }).catch(() => {})
    setWrong(mode === 'practice' ? t('lessons.wrongMove', 'Not the right move. Try again.') : t('lessons.tryAgain', 'Try the move shown by the arrow.'))
  }, [step, isUserTurn, stepIdx, steps.length, mode, t])

  const restart = () => { clearTimer(); setStepIdx(0); setWrong(null); setDone(false) }

  const prompt = done
    ? t('lessons.completed', 'Lesson complete!')
    : !step
      ? (steps.length === 0 ? t('common.noResults', 'No moves in this lesson.') : t('common.loading', 'Loading...'))
      : isUserTurn
        ? (mode === 'learn'
            ? (step.comment || t('openings.playMovePrompt', 'Play the move shown.'))
            : t('openings.findMove', 'Find the best move.'))
        : (mode === 'learn'
            ? (step.comment || t('openings.opponentMove', 'Opponent plays...'))
            : t('openings.opponentMove', 'Opponent plays...'))

  const plan = (chapter as any)?.plan
  const planText = plan ? ((plan as Record<string, string>)[lang] || (plan as Record<string, string>).en) : null
  const comment = (
    <div className="grid gap-2">
      <MascotBubble text={prompt} label={mode === 'learn' ? t('lessons.lesson', 'Learn') : t('lessons.practice', 'Practice')} />
      {planText && (
        <div className="rounded-xl border border-line bg-panel-2 px-3 py-2">
          <div className="text-[11px] font-bold uppercase tracking-wide text-fg-3">{t('openings.plan', 'Plan')}</div>
          <div className="mt-1 text-sm text-fg-2">{planText}</div>
        </div>
      )}
      {wrong && <p className="text-sm font-semibold text-bad">{wrong}</p>}
    </div>
  )

  const actions = (
    <div className="grid gap-2">
      <div className="grid grid-cols-3 gap-2">
        <button className={`btn !min-w-0 ${mode === 'learn' ? 'btn-primary' : ''}`} onClick={() => setMode('learn')}>{t('lessons.lesson', 'Learn')}</button>
        <button className={`btn !min-w-0 ${mode === 'practice' ? 'btn-primary' : ''}`} onClick={() => setMode('practice')}>{t('lessons.practice', 'Practice')}</button>
        <button className="btn !min-w-0" onClick={restart}>{t('common.reset', 'Reset')}</button>
      </div>
      {done && chapterIdx < chapters.length - 1 && (
        <button className="btn btn-primary w-full" onClick={() => { setChapterIdx((i) => i + 1) }}>{t('review.next', 'Next')}</button>
      )}
      {chapters.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {chapters.map((c, i) => (
            <button key={c.id} className={`btn btn-sm ${i === chapterIdx ? 'btn-primary' : ''}`} onClick={() => setChapterIdx(i)}>{c.title}</button>
          ))}
        </div>
      )}
    </div>
  )

  const roots = chapter?.tree ?? []
  const trapSans = new Set((pack.traps ?? []).map((trap) => trap.move))
  const sidelines = roots.slice(1)
  const chooseNode = (node: TreeNode | null) => {
    setSelectedNode(node)
    setMode('learn')
    setStepIdx(0)
    setWrong(null)
    setDone(false)
    sheetApi.close()
  }
  const treeContent = (
    <div className="grid gap-4">
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Main Line</div>
        <button className={`btn w-full justify-start ${selectedNode === null ? 'btn-primary' : ''}`} onClick={() => chooseNode(null)}>Main line</button>
      </div>
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Sidelines</div>
        <div className="grid gap-2">
          {sidelines.map((node) => (
            <button key={node.san} className={`btn w-full justify-start ${selectedNode === node ? 'btn-primary' : ''}`} onClick={() => chooseNode(node)}>
              {node.san}
            </button>
          ))}
          {sidelines.length === 0 && <p className="text-sm text-fg-3">No sidelines in this chapter.</p>}
        </div>
      </div>
      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Traps</div>
        <div className="grid gap-2">
          {roots.flatMap((root) => root.children ?? []).filter((node) => trapSans.has(node.san)).map((node) => (
            <button key={node.san} className="btn w-full justify-start border-danger/50" onClick={() => chooseNode(node)}>
              <span className="mr-2 h-2 w-2 rounded-full bg-danger" />{node.san}
            </button>
          ))}
        </div>
      </div>
      {chapters.length > 1 && (
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-fg-3">Chapters</div>
          <div className="grid grid-cols-2 gap-2">
            {chapters.map((c, i) => (
              <button key={c.id} className={`btn ${i === chapterIdx ? 'btn-primary' : ''}`} onClick={() => { setChapterIdx(i); setSelectedNode(null); sheetApi.close() }}>{c.title}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  const synced = fen === (done && step ? step.fenAfter : step ? step.fenBefore : (prevStep?.fenAfter ?? new Chess().fen()))
    && stepIdx >= 0
    && stepIdx <= steps.length
    && (practiceSide === 'w' || practiceSide === 'b')
    && (!step || typeof step.uci === 'string')
  const strip = (
    <div className="grid gap-1.5">
      {comment}
      <div className="flex items-center gap-2 text-xs text-fg-3">
        <span className="min-w-0 flex-1">{t('lessons.progress', 'Progress')}: {Math.min(stepIdx, steps.length)} / {steps.length}</span>
        <button className="btn btn-sm shrink-0" onClick={() => sheetApi.open('Lines / Tree', treeContent)}>Lines / Tree</button>
      </div>
    </div>
  )
  const context = (
    <div className="h-1.5 overflow-hidden rounded-full bg-raise-2">
      <div className="h-full rounded-full bg-accent-mark transition-all" style={{ width: `${steps.length ? (Math.min(stepIdx, steps.length) / steps.length) * 100 : 0}%` }} />
    </div>
  )

  return (
    <BoardShell
      title={entry.name}
      back={back}
      strip={strip}
      board={
        synced
          ? <Board
              fen={fen}
              orientation={practiceSide}
              lastMove={lastMove}
              movable={isUserTurn ? (practiceSide === 'w' ? 'white' : 'black') : 'none'}
              onMove={onMove}
              shapes={shapes}
              spotlight={spotlightSquares}
              onSpotlightDismiss={() => setSpotlightOff(true)}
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
  const chapter = Math.max(0, parseInt(sp.get('chapter') || '0', 10) || 0)
  return <CourseSession entry={entry} pack={pack} mode={mode} chapter={chapter} back="/openings?tab=library" />
}
