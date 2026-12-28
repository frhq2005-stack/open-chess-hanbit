import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'
import { loadTraps, type Trap } from './trapsData'
import { buildTrapLesson } from './trapCourse'

export default function TrapLesson() {
  const { trapId } = useParams<{ trapId: string }>()
  const { t } = useTranslation()
  const [trap, setTrap] = useState<Trap | null>(null)
  const [all, setAll] = useState<Trap[] | null>(null)
  const [ply, setPly] = useState(0)
  const [showRefutation, setShowRefutation] = useState(false)

  useEffect(() => {
    loadTraps().then((list) => {
      setAll(list)
      setTrap(list.find((item) => item.id === trapId) ?? null)
    })
  }, [trapId])

  const lesson = useMemo(() => (trap ? buildTrapLesson(trap) : null), [trap])
  const line = useMemo(
    () => (showRefutation && lesson?.refutation.length ? lesson.refutation : (lesson?.moves ?? [])),
    [showRefutation, lesson],
  )

  const view = useMemo(() => {
    const game = new Chess()
    const shown = line.slice(0, ply)
    for (const san of shown) {
      try { game.move(san) } catch { break }
    }
    const history = game.history({ verbose: true })
    const last = history[history.length - 1]
    return { fen: game.fen(), lastMove: last ? [last.from, last.to] as [string, string] : null }
  }, [line, ply])

  if (!all) return <div className="p-4 text-sm text-fg-2">{t('common.loading', 'Loading...')}</div>
  if (!trap || !lesson) return <div className="p-4 text-sm text-fg-2">{t('traps.notFound')}</div>

  const atEnd = ply >= line.length
  const atStart = ply <= 0

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <PageHeader title={trap.name} back="/traps" />
      <BoardLayout
        board={<Board fen={view.fen} orientation={trap.side === 'w' ? 'w' : 'b'} lastMove={view.lastMove} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="flex items-center gap-2">
                <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${trap.side === 'w' ? 'bg-raise-2 text-fg' : 'bg-fg text-bg'}`}>
                  {trap.side === 'w' ? 'W' : 'B'}
                </span>
                <div className="text-sm font-bold">{trap.opening} <span className="text-fg-3">{trap.eco}</span></div>
              </div>
              <div className="mt-1 text-xs text-fg-3">
                {trap.side === 'w' ? t('common.white') : t('common.black')} · {trap.level} · {trap.result}
                {trap.materialDelta ? ` · ${trap.materialDelta}` : ''}
              </div>
              {trap.patterns?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {trap.patterns.map((p) => <span key={p} className="rounded bg-raise px-1.5 py-0.5 text-[10px] text-fg-2">{p}</span>)}
                </div>
              )}
              <p className="mt-3 text-sm leading-relaxed text-fg-2">{trap.why}</p>
              {trap.criticalMove && (
                <p className="mt-2 text-xs text-fg-3">
                  Critical: <span className="font-semibold text-fg-2">{trap.criticalMove}</span>
                  {trap.criticalAnnotation ? ` ${trap.criticalAnnotation}` : ''}
                  {trap.refutationMove ? <> · Best: <span className="font-semibold text-fg-2">{trap.refutationMove}</span></> : null}
                </p>
              )}
            </Panel>

            <Panel className="p-4">
              <div className="flex flex-wrap gap-2">
                <button className="btn" onClick={() => setPly((p) => Math.max(0, p - 1))} disabled={atStart}>{t('review.prev')}</button>
                <button className="btn btn-primary" onClick={() => setPly((p) => Math.min(line.length, p + 1))} disabled={atEnd}>{t('review.next')}</button>
                <button className="btn" onClick={() => { setPly(0); setShowRefutation(false) }}>{t('review.start')}</button>
                {lesson.refutation.length > 0 && (
                  <button className={`btn ${showRefutation ? 'btn-primary' : ''}`} onClick={() => { setShowRefutation((v) => !v); setPly(0) }}>
                    {t('traps.refutation')}
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-x-1 gap-y-0.5 font-mono text-xs text-fg-2">
                {line.map((san, i) => {
                  const moveNo = Math.floor(i / 2) + 1
                  const isWhite = i % 2 === 0
                  const active = i === ply - 1
                  return (
                    <span key={i} className={active ? 'rounded bg-accent-soft px-1 font-bold text-accent-mark' : ''}>
                      {isWhite ? `${moveNo}. ` : ''}{san}
                    </span>
                  )
                })}
              </div>

              {showRefutation && trap.refutation && (
                <div className="mt-3 rounded bg-raise p-3 text-sm text-fg-2">
                  <div className="mb-1 text-xs font-bold uppercase tracking-wide text-fg-3">{t('traps.refutation')}</div>
                  {trap.refutation}
                </div>
              )}
            </Panel>
          </div>
        }
      />
    </div>
  )
}
