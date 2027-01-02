import type { ReactNode } from 'react'
import { PageHeader } from './kit'

/**
 * Improved lesson layout: big board at top, comment below, actions at bottom.
 * All proportions are responsive and sized for 320x640 / 360x640 mobile safety.
 * Only the comment area scrolls naturally; board and actions are firmly fixed.
 */
export function LessonLayout({
  title,
  sub,
  back,
  board,
  comment,
  actions,
  meta,
}: {
  title: string
  sub?: string
  back: string
  board: ReactNode
  comment: ReactNode
  actions: ReactNode
  meta?: ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col min-h-screen">
      <div className="shrink-0 px-1">
        <PageHeader title={title} sub={sub} back={back} />
      </div>
      <div className="flex flex-col min-h-0 gap-2">
        {/* Board area - takes majority of vertical space */}
        <div className="flex-1 flex flex-col items-center gap-1 px-2 pb-1">
          <div className="shrink-0" style={{ width: 'min(100vw - 0.5rem, calc(100dvh - 190px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))', maxWidth: '100%' }}>
            {board}
          </div>

          {/* Comment - scrolls naturally if content overflows */}
          {comment && (
            <div className="shrink-0 overflow-hidden rounded-xl bg-panel-2 p-3" style={{ maxWidth: 'min(100vw - 0.5rem, calc(100dvh - 190px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))' }}>
              {comment}
            </div>
          )}

          {/* Actions - always visible at bottom of board area */}
          {actions && (
            <div className="shrink-0 flex items-center justify-center py-2" style={{ maxWidth: 'min(100vw - 0.5rem, calc(100dvh - 190px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))' }}>
              {actions}
            </div>
          )}
        </div>
      </div>

      {meta && (
        <div className="mt-2 text-center text-[10px] text-fg-3">{meta}</div>
      )}
    </div>
  )
}