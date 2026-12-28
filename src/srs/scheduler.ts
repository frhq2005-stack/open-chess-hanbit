import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs'
import { db, put, type SrsKind, type SrsRow } from '../db/db'

const f = fsrs()

export type SrsRating = 'again' | 'hard' | 'good' | 'easy'
const RATING: Record<SrsRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
}

export function srsId(kind: SrsKind, refId: string) {
  return `srs:${kind}:${refId}`
}

function rowToCard(row: SrsRow): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: 0,
    scheduled_days: Math.max(0, Math.round(row.stability)),
    reps: row.reps,
    lapses: row.lapses,
    state: row.state as State,
    last_review: row.lastReview ? new Date(row.lastReview) : undefined,
    learning_steps: 0,
  }
}

function cardToRow(kind: SrsKind, refId: string, card: Card, rating: Grade, now: number, existingId?: string, tags?: { openingId?: string; trapId?: string }): Omit<SrsRow, 'updatedAt'> {
  return {
    id: existingId ?? srsId(kind, refId),
    kind,
    refId,
    due: card.due.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as number,
    lastReview: now,
    lastRating: rating as number,
    ...tags,
  }
}

export async function getSrs(kind: SrsKind, refId: string): Promise<SrsRow | undefined> {
  const row = await db.srs.get(srsId(kind, refId))
  return row && !row.deleted ? row : undefined
}

export async function gradeSrs(kind: SrsKind, refId: string, rating: SrsRating, now = Date.now(), tags?: { openingId?: string; trapId?: string }): Promise<SrsRow> {
  const existing = await getSrs(kind, refId)
  const card = existing ? rowToCard(existing) : createEmptyCard(new Date(now))
  const grade = RATING[rating]
  const result = f.next(card, new Date(now), grade)
  const row = cardToRow(kind, refId, result.card, grade, now, existing?.id, tags)
  return await put<SrsRow>('srs', row)
}

/** Record a binary result (correct/incorrect) as Good/Again. */
export async function recordSrsResult(kind: SrsKind, refId: string, correct: boolean, now = Date.now(), tags?: { openingId?: string; trapId?: string }): Promise<SrsRow> {
  return gradeSrs(kind, refId, correct ? 'good' : 'again', now, tags)
}

export async function dueSrsItems(kind: SrsKind, now = Date.now(), limit = 50): Promise<SrsRow[]> {
  const rows = await db.srs.where('[kind+due]').between([kind, 0], [kind, now]).toArray()
  return rows.filter((r) => !r.deleted).sort((a, b) => a.due - b.due).slice(0, limit)
}

export async function dueSrsCount(kind: SrsKind, now = Date.now()): Promise<number> {
  const rows = await db.srs.where('[kind+due]').between([kind, 0], [kind, now]).toArray()
  return rows.filter((r) => !r.deleted).length
}

export async function srsStats(kind: SrsKind, now = Date.now()) {
  const rows = (await db.srs.where('kind').equals(kind).toArray()).filter((r) => !r.deleted)
  const due = rows.filter((r) => r.due <= now).length
  const learned = rows.filter((r) => r.reps > 0).length
  return { total: rows.length, due, learned }
}
