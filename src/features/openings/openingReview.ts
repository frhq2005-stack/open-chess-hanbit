import { kvGet, kvSet } from '../../db/db'

const KEY = 'openingReview'

export interface ReviewEntry {
  seen: number
  missed: number
  last: number
}

export type OpeningReviewMap = Record<string, Record<string, ReviewEntry>>

export function reviewKey(sans: string[]): string {
  return sans.join(' ')
}

export function reviewPriority(entry: ReviewEntry | undefined, now: number): number {
  if (!entry) return 1
  return (entry.missed * 2 - entry.seen + 1) * (0.4 + 0.6 * Math.min(1, (now - entry.last) / 216000))
}

export function applyReview(
  all: OpeningReviewMap,
  packId: string,
  items: { key: string; missed: boolean }[],
  now: number,
): OpeningReviewMap {
  const next: Record<string, ReviewEntry> = { ...(all[packId] as Record<string, ReviewEntry> | undefined) }
  for (const item of items) {
    const prev = next[item.key] ?? { seen: 0, missed: 0, last: 0 }
    next[item.key] = { seen: prev.seen + 1, missed: prev.missed + (item.missed ? 1 : 0), last: now }
  }
  return { ...all, [packId]: next }
}

export function reviewStats(all: OpeningReviewMap, packId: string) {
  const entries = Object.values(all[packId] ?? ({} as Record<string, ReviewEntry>))
  return { practiced: entries.length, shaky: entries.filter((e) => e.missed > 0).length }
}

export async function loadOpeningReview(): Promise<OpeningReviewMap> {
  return kvGet<OpeningReviewMap>(KEY, {})
}

export async function saveOpeningReview(value: OpeningReviewMap): Promise<void> {
  await kvSet(KEY, value)
}
