import type { ReactNode } from 'react'
import { PageHeader } from './kit'

/**
 * Compact lesson layout: header, board, comment, buttons all visible without page scroll.
 * Only the comment area scrolls. Sized for 360x640.
 */
export function LessonLayout({
  title,
  back,
  board,
  comment,
  actions,
  meta,
}: {
  title: string
  back: string
  board: ReactNode
  comment: ReactNode
  actions: ReactNode
  meta?: ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col" style={{ height: 'calc(100dvh - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom))', overflow: 'hidden' }}>
      <div className="shrink-0 px-1">
        <PageHeader title={title} back={back} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center gap-1.5 px-2 pb-1">
        <div className="shrink-0" style={{ width: 'min(100vw - 0.5rem, calc(100dvh - 210px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))', maxWidth: '100%' }}>
          {board}
        </div>
        {meta && <div className="w-full shrink-0" style={{ maxWidth: 'min(100vw - 0.5rem, calc(100dvh - 210px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))' }}>{meta}</div>}
        <div className="w-full min-h-0 flex-1 overflow-auto rounded-xl" style={{ maxWidth: 'min(100vw - 0.5rem, calc(100dvh - 210px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))' }}>
          {comment}
        </div>
        <div className="w-full shrink-0 pt-1" style={{ maxWidth: 'min(100vw - 0.5rem, calc(100dvh - 210px - var(--inset-top) - var(--bottom-nav) - var(--inset-bottom)))', paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>
          {actions}
        </div>
      </div>
    </div>
  )
}
