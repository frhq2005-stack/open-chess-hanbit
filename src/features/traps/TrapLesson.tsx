import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chess } from 'chess.js'
import { Board } from '../../board/Board'
import { BoardLayout } from '../../board/BoardLayout'
import { PageHeader, Panel } from '../../ui/kit'
import { buildTrapLesson } from './trapCourse'
import { loadTraps, type Trap } from './trapsData'

export default function TrapLesson() {
  const { trapId } = useParams<{ trapId: string }>()
  const { t } = useTranslation()
  const [trap, setTrap] = useState<Trap | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ply, setPly] = useState(0)
  const [showRefutation, setShowRefutation] = useState(false)

  useEffect(() => {
    let on = true
    loadTraps()
      .then((traps) => { if (on) setTrap(traps.find((x) => x.id === trapId) ?? null) })
      .catch((e: unknown) => { if (on) setError(e instanceof Error ? e.message : String(e)) })
    return () => { on = false }
  }, [trapId])

  const lesson = useMemo(() => (trap ? buildTrapLesson(trap) : null), [trap])
  const line = useMemo(
    () => (showRefutation && lesson?.refutation.length ? lesson.refutation : (lesson?.moves ?? [])),
    [showRefutation, lesson],
  )

  const view = useMemo(() => {
    const game = new Chess()
    const moves = line.slice(0, ply)
    for (const m of moves) {
      try { game.move(m) } catch { break }
    }
    const history = game.history({ verbose: true })
    const last = history[history.length - 1]
    return { fen: game.fen(), lastMove: last ? [last.from, last.to] as [string, string] : null }
  }, [line, ply])

  if (error) return <div className="p-4 text-sm text-fg-2">{error}</div>
  if (!trap || !lesson) return <div className="p-4 text-sm text-fg-2">{t('traps.notFound')}</div>

  const atEnd = ply >= line.length
  const atStart = ply <= 0

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader title={trap.name} back="/traps" />
      <BoardLayout
        board={<Board fen={view.fen} orientation={trap.side === 'w' ? 'w' : 'b'} lastMove={view.lastMove} />}
        side={
          <div className="grid gap-3 p-4">
            <Panel className="p-4">
              <div className="text-sm font-bold">{trap.opening} <span className="text-fg-3">{trap.eco}</span></div>
              <div className="mt-1 text-xs text-fg-3">{trap.side === 'w' ? t('common.white') : t('common.black')} · {trap.level}</div>
              <p className="mt-3 text-sm text-fg-2">{trap.why}</p>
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
              <div className="mt-3 font-mono text-xs text-fg-2 break-words">{line.join(' ')}</div>
              {showRefutation && trap.refutation && <p className="mt-3 text-sm text-fg-2">{trap.refutation}</p>}
            </Panel>
          </div>
        }
      />
    </div>
  )
}
