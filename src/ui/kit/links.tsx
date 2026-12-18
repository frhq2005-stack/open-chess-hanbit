import type { AnchorHTMLAttributes } from 'react'

/**
 * A link that leaves the app: always a new tab, and the opener is never handed to the other page.
 * One component keeps that policy in one place instead of repeating it on every anchor.
 */
export function ExternalLink({ className = '', children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={className} {...rest}>
      {children}
    </a>
  )
}
