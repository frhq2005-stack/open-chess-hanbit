import { useEffect, useState, type ReactNode } from 'react'
import { DotsThreeVertical, X } from '@phosphor-icons/react'
import { PageHeader } from './kit'
import { CoachAvatar, type CoachMood } from './CoachAvatar'
import type { CoachMode } from '../chess/coachExplain'

type SheetState = { title: string; content: ReactNode } | null

export function BottomSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="board-shell__sheet-backdrop" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="board-shell__sheet" onClick={(e) => e.stopPropagation()}>
        <div className="board-shell__sheet-handle" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2 px-4 pb-2">
          <h2 className="text-sm font-bold text-fg">{title}</h2>
          <button className="btn btn-ghost btn-icon !min-h-10 !min-w-10" onClick={onClose} aria-label="Close">
            <X size={20} weight="bold" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
      </div>
    </div>
  )
}

/**
 * Zero-scroll board cockpit (Sprint 1). 5 zones: header, coach/eval strip, board, context strip, action dock.
 * Secondary content lives in a slide-up bottom sheet so the board never leaves the viewport.
 * Board is sized to fill the available vertical space proportionally.
 */
export function BoardShell({
  title,
  sub,
  back,
  headerRight,
  strip,
  stripClassName,
  coach,
  board,
  context,
  actions,
  sheet,
  onSheetClose,
}: {
  title: string
  sub?: string
  back?: string
  headerRight?: ReactNode
  strip?: ReactNode
  stripClassName?: string
  coach?: { mood?: CoachMood; text: string; mode?: CoachMode; onModeChange?: (m: CoachMode) => void; hideAvatar?: boolean }
  board: ReactNode
  context?: ReactNode
  actions: ReactNode
  sheet?: SheetState
  onSheetClose?: () => void
}) {
  return (
    <div className="board-shell mx-auto max-w-5xl">
      <div className="board-shell__header px-2">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><PageHeader title={title} sub={sub} back={back} /></div>
          {headerRight}
        </div>
      </div>
      {(coach || strip) && (
        <div className={`board-shell__strip px-2 ${stripClassName ?? ''}`}>
          {coach ? <CoachStrip mood={coach.mood ?? 'neutral'} text={coach.text} mode={coach.mode ?? 'simple'} onModeChange={coach.onModeChange} hideAvatar={coach.hideAvatar} /> : strip}
        </div>
      )}
      <div className="board-shell__board-wrap flex-1">
        <div className="board-shell__board">{board}</div>
      </div>
      {context && <div className="board-shell__context px-2">{context}</div>}
      <div className="board-shell__actions px-2">{actions}</div>
      <BottomSheet open={!!sheet} title={sheet?.title ?? ''} onClose={onSheetClose ?? (() => {})}>
        {sheet?.content}
      </BottomSheet>
    </div>
  )
}

export function MenuButton({ onClick, label = 'More' }: { onClick: () => void; label?: string }) {
  return (
    <button className="btn btn-ghost btn-icon !min-h-10 !min-w-10 shrink-0" onClick={onClick} aria-label={label} title={label}>
      <DotsThreeVertical size={22} weight="bold" />
    </button>
  )
}

function CoachStrip({ mood, text, mode, onModeChange, hideAvatar }: { mood: CoachMood; text: string; mode: CoachMode; onModeChange?: (m: CoachMode) => void; hideAvatar?: boolean }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-line bg-panel px-2 py-1.5" style={{ minHeight: hideAvatar ? 40 : 48 }}>
      {!hideAvatar && <CoachAvatar mood={mood} size={44} />}
      <p className="min-w-0 flex-1 text-[14px] leading-5 text-fg" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{text}</p>
      <button
        type="button"
        className="btn btn-sm !min-h-8 shrink-0 !px-2 text-[11px]"
        onClick={() => onModeChange?.(mode === 'simple' ? 'notation' : 'simple')}
        aria-label={mode === 'simple' ? 'Switch to notation' : 'Switch to simple words'}
        title={mode === 'simple' ? 'Notation' : 'Simple words'}
      >
        {mode === 'simple' ? 'Simple' : 'Notation'}
      </button>
    </div>
  )
}

export function useSheet() {
  const [sheet, setSheet] = useState<SheetState>(null)
  return { sheet, open: (title: string, content: ReactNode) => setSheet({ title, content }), close: () => setSheet(null) }
}