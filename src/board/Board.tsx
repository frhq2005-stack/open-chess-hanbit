import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Config } from '@lichess-org/chessground/config'
import type { Key } from '@lichess-org/chessground/types'
import type { DrawShape } from '@lichess-org/chessground/draw'
import { Chess } from 'chess.js'
import { useTranslation } from 'react-i18next'
import { toDests, isPromotion } from '../chess/util'
import { ROLE_BY_LETTER } from '../chess/pieces'
import type { GameEnd, Side } from '../chess/types'
import { useSettings } from '../settings'
import type { Quality } from '../chess/quality'
import { QualityBadge } from './QualityIcon'
import { PieceSprite } from './PieceIcon'
import { OutcomeMarks } from './OutcomeMarks'
import { cornerPercent, squareCell, toSide, type BoardSide } from './geometry'
import { knightArrowPath } from './arrowPath'
import { useBoardPrefs } from './useBoardPrefs'
import { addPremove, plyOf, premoveLegal, virtualPlacement, type Premove } from './premoves'
import { PromotionPicker } from './PromotionPicker'
import { BRUSHES } from './brushes'
import { PencilSimple } from '@phosphor-icons/react'

const DRAW_COLORS = ['green', 'red', 'blue', 'yellow'] as const
type DrawColor = (typeof DRAW_COLORS)[number]
const DRAW_HEX: Record<DrawColor, string> = { green: '#00E676', red: '#FF1744', blue: '#00B0FF', yellow: '#FFEA00' }

export interface BoardProps {
  fen: string
  orientation?: BoardSide
  /** which side may move; 'none' locks the board */
  movable?: BoardSide | 'both' | 'none'
  lastMove?: [string, string] | null
  onMove?: (from: string, to: string, promotion?: string) => void
  shapes?: DrawShape[]
  badge?: { square: string; quality: Quality } | null
  /** extra square classes, e.g. hints or wrong-move flashes */
  highlights?: Map<string, string>
  /** dim all squares except these (lesson explanation). Tap board to dismiss via onSpotlightDismiss. */
  spotlight?: string[] | null
  onSpotlightDismiss?: () => void
  premoves?: boolean
  /** finished game: marks both kings with the outcome (an imported game's reason may be any text) */
  outcome?: GameEnd<string> | null
  className?: string
}

const PROMOTIONS = ['q', 'n', 'r', 'b'] as const

/** Re-renders only when what it shows changes; `onMove` is read through a ref, so a new callback doesn't count. */
export const Board = memo(BoardView, (a, b) => {
  for (const k of Object.keys({ ...a, ...b }) as (keyof BoardProps)[]) if (k !== 'onMove' && a[k] !== b[k]) return false
  return true
})

function BoardView({
  fen,
  orientation: orientationProp = 'w',
  movable: movableProp = 'none',
  lastMove,
  onMove,
  shapes,
  badge,
  highlights,
  spotlight,
  onSpotlightDismiss,
  premoves = false,
  outcome,
  className = '',
}: BoardProps) {
  const { t } = useTranslation()
  const el = useRef<HTMLDivElement>(null)
  const drawLayer = useRef<HTMLDivElement>(null)
  const api = useRef<Api | null>(null)
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove
  const fenRef = useRef(fen)
  fenRef.current = fen
  const settings = useBoardPrefs()
  const side = toSide(orientationProp)
  // chessground names the sides in full
  const orientation = side === 'w' ? 'white' : 'black'
  const movable = movableProp === 'both' || movableProp === 'none' ? movableProp : toSide(movableProp) === 'w' ? 'white' : 'black'
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null)
  // moves queued while the opponent thinks; chessground holds only one, so the queue lives here
  const [queue, setQueue] = useState<Premove[]>([])
  const queueOn = premoves && (movable === 'white' || movable === 'black')
  const [drawColor, setDrawColor] = useState<DrawColor | null>(null)
  const [userShapes, setUserShapes] = useState<DrawShape[]>([])

  const chess = useMemo(() => {
    try {
      return new Chess(fen)
    } catch {
      return null
    }
  }, [fen])

  const myTurn = chess?.turn() === (movable === 'black' ? 'b' : 'w')
  // on our turn the first queued move is about to be played: keep showing it unless it can't be
  const shown = queueOn && queue.length && (!myTurn || premoveLegal(fen, queue[0])) ? queue : null
  const boardFen = useMemo(() => (shown ? virtualPlacement(fen, shown) : fen), [fen, shown])
  const queued = useMemo(() => {
    const base = new Map(highlights)
    if (shown) {
      for (const m of shown) {
        base.set(m.from, 'current-premove')
        base.set(m.to, 'current-premove')
      }
    }
    if (spotlight && spotlight.length > 0) {
      for (const sq of spotlight) base.set(sq as Key, ((base.get(sq as Key) ? base.get(sq as Key) + ' ' : '') + 'spotlight-lit'))
    }
    return base.size > 0 ? base : highlights
  }, [shown, highlights, spotlight])

  const arrowShapes = useMemo(() => userShapes.filter((s) => s.dest), [userShapes])
  const highlightShapes = useMemo(() => userShapes.filter((s) => !s.dest), [userShapes])
  const mergedShapes = useMemo(() => [...(shapes ?? []), ...arrowShapes], [shapes, arrowShapes])

  const config: Config = useMemo(() => {
    const turn = chess?.turn() === 'b' ? 'black' : 'white'
    // a bare FEN has no history, and the 50-move rule needs a claim: only a position with no
    // legal play locks the board (games that ended otherwise pass movable 'none')
    const canMove = !drawColor && movable !== 'none' && chess && !chess.isCheckmate() && !chess.isStalemate() && !chess.isInsufficientMaterial()
    return {
      fen: boardFen,
      orientation,
      turnColor: turn,
      check: chess?.inCheck() ? turn : false,
      lastMove: (lastMove ?? undefined) as Key[] | undefined,
      coordinates: settings.coords,
      animation: { enabled: settings.animation, duration: 180 },
      highlight: { lastMove: true, check: true, custom: queued as Map<Key, string> | undefined },
      movable: {
        free: false,
        color: canMove ? (movable === 'both' ? turn : movable) : undefined,
        dests: canMove && chess ? toDests(chess) : new Map(),
        showDests: settings.showDests,
      },
      premovable: { enabled: queueOn && !drawColor },
      draggable: { enabled: !drawColor, showGhost: true },
      selectable: { enabled: !drawColor },
      drawable: { enabled: true, autoShapes: mergedShapes, brushes: BRUSHES, defaultBrush: drawColor ?? 'green' },
    }
  }, [boardFen, orientation, movable, lastMove, settings.coords, settings.animation, settings.showDests, mergedShapes, queued, chess, queueOn, drawColor])

  // mount once
  useEffect(() => {
    if (!el.current) return
    api.current = Chessground(el.current, {
      ...config,
      movable: {
        ...config.movable,
        events: {
          after: (orig, dest) => {
            const c = new Chess(fenRef.current)
            if (isPromotion(c, orig, dest)) {
              if (useSettings.getState().autoQueen) onMoveRef.current?.(orig, dest, 'q')
              else setPromo({ from: orig, to: dest })
            } else onMoveRef.current?.(orig, dest)
          },
        },
      },
      premovable: {
        ...config.premovable,
        events: {
          // take the premove off chessground's single slot and into the queue
          set: (orig, dest) => {
            api.current?.cancelPremove()
            setQueue((q) => addPremove(fenRef.current, q, orig, dest))
          },
        },
      },
    })
    const stopKnightArrows = bendKnightArrows(el.current)
    return () => {
      stopKnightArrows()
      api.current?.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    api.current?.set(config)
  }, [config])

  // a finished game, or browsing back through it, drops the queue
  useEffect(() => {
    if (!queueOn) setQueue([])
  }, [queueOn])

  // premoves fire as soon as it's our turn again, once per position (a premove can land just
  // after the turn came back); one that became illegal clears the rest, planned around it.
  // The queue follows the game one move at a time: a takeback or a new game drops it.
  const lastPly = useRef(plyOf(fen))
  const firedAt = useRef<string | null>(null)
  useEffect(() => {
    const ply = plyOf(fen)
    const jumped = ply !== lastPly.current && ply !== lastPly.current + 1
    lastPly.current = ply
    if (jumped) return setQueue([])
    if (!queueOn || !myTurn || !queue.length || firedAt.current === fen) return
    firedAt.current = fen
    const [next, ...rest] = queue
    const legal = premoveLegal(fen, next)
    setQueue(legal ? rest : [])
    if (legal) onMoveRef.current?.(next.from, next.to, next.promotion)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, myTurn, queueOn, queue.length])

  // draw mode: drag to draw arrows, tap to highlight squares
  useEffect(() => {
    const root = drawLayer.current
    if (!root || !drawColor) return
    let from: Key | null = null
    let drawing = false
    const keyAt = (clientX: number, clientY: number) => api.current?.getKeyAtDomPos([clientX, clientY]) ?? null
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      const k = keyAt(e.clientX, e.clientY)
      if (!k) return
      from = k
      drawing = true
      e.preventDefault()
      e.stopPropagation()
      try { (e.target as HTMLElement).setPointerCapture?.(e.pointerId) } catch {}
    }
    const up = (e: PointerEvent) => {
      if (!drawing || e.button !== 0 || !from) return
      const to = keyAt(e.clientX, e.clientY) ?? from
      const brush = drawColor
      if (from === to) {
        setUserShapes((cur) => {
          const exists = cur.findIndex((s) => !s.dest && s.orig === to && s.brush === brush)
          if (exists >= 0) return cur.filter((_, i) => i !== exists)
          return [...cur, { orig: to, brush }]
        })
      } else {
        setUserShapes((cur) => {
          const exists = cur.findIndex((s) => s.orig === from && s.dest === to && s.brush === brush)
          if (exists >= 0) return cur.filter((_, i) => i !== exists)
          return [...cur, { orig: from as Key, dest: to, brush }]
        })
      }
      from = null
      drawing = false
      e.preventDefault()
      e.stopPropagation()
    }
    root.addEventListener('pointerdown', down, { capture: true })
    window.addEventListener('pointerup', up, { capture: true })
    return () => {
      root.removeEventListener('pointerdown', down, { capture: true } as any)
      window.removeEventListener('pointerup', up, { capture: true } as any)
    }
  }, [drawColor])

  // a right-click, tapping an empty or enemy square with nothing selected, or Escape cancels the queue
  useEffect(() => {
    const root = el.current
    if (!root || !queue.length) return
    const down = (e: PointerEvent) => {
      const cg = api.current
      if (e.button === 2) return setQueue([])
      if (!cg || e.button !== 0 || cg.state.selected) return
      const key = cg.getKeyAtDomPos([e.clientX, e.clientY])
      const piece = key && cg.state.pieces.get(key)
      if (key && piece?.color !== cg.state.movable.color) setQueue([])
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQueue([])
    }
    root.addEventListener('pointerdown', down, true)
    window.addEventListener('keydown', esc)
    return () => {
      root.removeEventListener('pointerdown', down, true)
      window.removeEventListener('keydown', esc)
    }
  }, [queue.length])


  // clear user drawings when board position context fully resets? no - keep them.
  // Badge position as a percentage of the board
  const badgePos = useMemo(() => (badge ? cornerPercent(badge.square, side, 1.5) : null), [badge, side])
  const kings = useMemo(() => (outcome && chess ? kingSquares(chess) : null), [outcome, chess])

  const promoColor = chess?.turn() === 'b' ? 'b' : 'w'

  const spotlightActive = !!spotlight && spotlight.length > 0
  return (
    <div className={`w-full ${className} ${spotlightActive ? 'board-spotlight' : ''}`} onClick={spotlightActive ? onSpotlightDismiss : undefined}>
      <div className={`relative aspect-square w-full select-none overflow-hidden rounded-[14px] border-[2.5px] border-[#23262F] shadow-[4px_4px_0_0_#23262F] ${drawColor ? 'touch-none' : ''}`}>
        {/* chessground rounds the board down to whole pixels per square: centre it so the spare pixels split on both sides */}
        <div ref={el} style={{ position: 'absolute', inset: 0 }} className="[&_cg-container]:left-1/2 [&_cg-container]:-translate-x-1/2" />
        {highlightShapes.length > 0 && (
          <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden>
            {highlightShapes.map((s, i) => {
              const file = s.orig.charCodeAt(0) - 97
              const rank = Number(s.orig[1]) - 1
              const x = side === 'w' ? file : 7 - file
              const y = side === 'w' ? 7 - rank : rank
              const color = DRAW_HEX[(s.brush as DrawColor)] ?? '#00E676'
              return <rect key={`${s.orig}-${s.brush}-${i}`} x={x} y={y} width={1} height={1} fill={color} opacity={0.45} />
            })}
          </svg>
        )}
        {drawColor && <div ref={drawLayer} className="absolute inset-0 z-30 touch-none cursor-crosshair" aria-hidden />}
        {badge && badgePos && <QualityBadge quality={badge.quality} style={badgePos} />}
        {outcome && kings && <OutcomeMarks kings={kings} outcome={outcome} orientation={side} />}
        {promo && (
          <PromotionPicker
            col={squareCell(promo.to, side).col}
            fromTop={promoColor === side}
            options={PROMOTIONS.map((p) => ({ id: p, label: t(`common.piece.${ROLE_BY_LETTER[p]}`), piece: <PieceSprite role={ROLE_BY_LETTER[p]} color={promoColor} /> }))}
            onPick={(p) => {
              const m = promo
              setPromo(null)
              if (p) onMoveRef.current?.(m.from, m.to, p)
              else api.current?.set(config)
            }}
          />
        )}
      </div>
      <div className="mt-1 flex items-center justify-start gap-2">
        <button
          type="button"
          className={`btn btn-sm btn-icon ${drawColor ? 'btn-primary' : ''}`}
          aria-label={t('common.draw', 'Draw')}
          aria-pressed={!!drawColor}
          title={t('common.draw', 'Draw')}
          onClick={() => setDrawColor((cur) => (cur ? null : 'green'))}
        >
          <PencilSimple size={18} weight="bold" />
        </button>
        {drawColor && (
          <>
            {DRAW_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`draw ${c}`}
                aria-pressed={drawColor === c}
                title={c}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${drawColor === c ? 'border-fg scale-110' : 'border-transparent opacity-70'}`}
                style={{ backgroundColor: DRAW_HEX[c] }}
                onClick={() => setDrawColor(c)}
              />
            ))}
            <button
              type="button"
              className="btn btn-sm px-2 text-xs"
              onClick={() => setUserShapes((cur) => cur.slice(0, -1))}
              disabled={userShapes.length === 0}
              title={t('common.undo', 'Undo')}
            >
              {t('common.undo', 'Undo')}
            </button>
            <button
              type="button"
              className="btn btn-sm px-2 text-xs"
              onClick={() => setUserShapes([])}
              title={t('common.clear', 'Clear')}
            >
              {t('common.clear', 'Clear')}
            </button>
          </>
        )}
        {!drawColor && userShapes.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-sm px-2 text-xs"
              onClick={() => setUserShapes((cur) => cur.slice(0, -1))}
              title={t('common.undo', 'Undo')}
            >
              {t('common.undo', 'Undo')}
            </button>
            <button
              type="button"
              className="btn btn-sm px-2 text-xs"
              onClick={() => setUserShapes([])}
              title={t('common.clear', 'Clear')}
            >
              {t('common.clear', 'Clear')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Where each king stands. */
function kingSquares(chess: Chess): Partial<Record<Side, string>> {
  const kings: Partial<Record<Side, string>> = {}
  for (const row of chess.board()) for (const p of row) if (p?.type === 'k') kings[p.color] = p.square
  return kings
}

/**
 * chessground draws every arrow straight; knight jumps read better as an L.
 * Arrows are SVG lines in square units, so any line spanning (1,2) or (2,1)
 * squares is swapped for a path that runs the long leg first, keeping the
 * stroke, marker and the end margin chessground applied.
 */
function bendKnightArrows(root: HTMLElement): () => void {
  const bend = () => {
    for (const line of root.querySelectorAll<SVGLineElement>('svg.cg-shapes line')) {
      const x1 = Number(line.getAttribute('x1'))
      const y1 = Number(line.getAttribute('y1'))
      const x2 = Number(line.getAttribute('x2'))
      const y2 = Number(line.getAttribute('y2'))
      const d = knightArrowPath(x1, y1, x2, y2)
      if (!d) continue
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      for (const attr of line.getAttributeNames()) {
        if (!['x1', 'y1', 'x2', 'y2'].includes(attr)) path.setAttribute(attr, line.getAttribute(attr)!)
      }
      path.setAttribute('d', d)
      path.setAttribute('fill', 'none')
      path.setAttribute('stroke-linejoin', 'round')
      line.replaceWith(path)
    }
  }
  const obs = new MutationObserver(bend)
  obs.observe(root, { childList: true, subtree: true })
  bend()
  return () => obs.disconnect()
}
