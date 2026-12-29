import { Chess } from 'chess.js'
import { db, kvGet, kvSet } from '../../db/db'
import { stamp } from '../../db/stamp'
import type { PackColor, TreeNode } from './packCatalog'

const STORAGE_KEY = 'manualOpenings'
export const MANUAL_OPENINGS_FORMAT = 'hanbit-manual-openings'

export interface ManualOpeningLine {
  id: string
  kind: 'main' | 'variation' | 'sub-variation'
  frequency?: 'common' | 'rare'
  chapter?: string
  label: string
  pgn: string
  notes: string[]
}

export interface ManualOpening {
  id: string
  updatedAt: number
  name: string
  eco: string
  summary: string
  color: PackColor
  tags?: string[]
  lines: ManualOpeningLine[]
}

export function buildManualOpeningTree(lines: ManualOpeningLine[]): TreeNode[] {
  const roots: TreeNode[] = []
  for (const line of lines) {
    let siblings = roots
    const sans = parseManualLine(line.pgn)
    sans.forEach((san, index) => {
      const note = line.notes[index]?.trim()
      let node = siblings.find((move) => move.san === san)
      if (!node) {
        node = { san, ...(note ? { comment: { en: note } } : {}) }
        siblings.push(node)
      } else if (note && !node.comment) {
        node.comment = { en: note }
      }
      if (index < sans.length - 1) {
        node.children ??= []
        siblings = node.children
      }
    })
  }
  return roots
}

export type ManualOpeningDraft = Omit<ManualOpening, 'id' | 'updatedAt' | 'lines' | 'tags'> & {
  id?: string
  tags?: string[]
  lines: Array<Omit<ManualOpeningLine, 'id'> & { id?: string }>
}

export class ManualOpeningError extends Error {
  constructor(readonly code: 'invalid-opening' | 'invalid-line' | 'invalid-backup') {
    super(code)
    this.name = 'ManualOpeningError'
  }
}

function createId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`
}

export function parseManualLine(pgn: string): string[] {
  if (!pgn.trim()) throw new ManualOpeningError('invalid-line')
  try {
    const game = new Chess()
    game.loadPgn(pgn)
    const sans = game.history()
    if (!sans.length) throw new ManualOpeningError('invalid-line')
    return sans
  } catch {
    throw new ManualOpeningError('invalid-line')
  }
}

function numberedPgn(sans: string[]) {
  return sans.map((san, index) => `${index % 2 === 0 ? `${Math.floor(index / 2) + 1}. ` : ''}${san}`).join(' ')
}

function normalizeOpening(value: unknown, requireId = false): ManualOpening {
  if (!value || typeof value !== 'object') throw new ManualOpeningError('invalid-backup')
  const row = value as Partial<ManualOpening>
  if (
    typeof row.name !== 'string'
    || !row.name.trim()
    || (row.color !== 'w' && row.color !== 'b')
    || !Array.isArray(row.lines)
    || row.lines.length === 0
    || (requireId && (typeof row.id !== 'string' || !row.id.trim()))
  ) throw new ManualOpeningError('invalid-opening')

  const lines = row.lines.map((value): ManualOpeningLine => {
    if (!value || typeof value !== 'object') throw new ManualOpeningError('invalid-line')
    const line = value as Partial<ManualOpeningLine>
    if (
      (line.kind !== 'main' && line.kind !== 'variation' && line.kind !== 'sub-variation')
      || typeof line.pgn !== 'string'
      || typeof line.label !== 'string'
      || (line.notes !== undefined && (!Array.isArray(line.notes) || !line.notes.every((note) => typeof note === 'string')))
    ) throw new ManualOpeningError('invalid-line')
    const sans = parseManualLine(line.pgn)
    return {
      id: typeof line.id === 'string' && line.id.trim() ? line.id : createId('line'),
      kind: line.kind,
      frequency: (line as any).frequency === 'common' || (line as any).frequency === 'rare' ? (line as any).frequency : undefined,
      chapter: typeof (line as any).chapter === 'string' && (line as any).chapter.trim() ? (line as any).chapter.trim().slice(0, 20) : undefined,
      label: line.label.trim(),
      pgn: numberedPgn(sans),
      notes: sans.map((_, index) => line.notes?.[index] ?? ''),
    }
  })

  if (new Set(lines.map((line) => line.id)).size !== lines.length) throw new ManualOpeningError('invalid-opening')
  const tags = Array.isArray((row as any).tags) ? (row as any).tags.filter((t: unknown) => typeof t === 'string' && t.trim()).map((t: string) => t.trim()).slice(0, 12) : []
  return {
    id: typeof row.id === 'string' && row.id.trim() ? row.id : createId('opening'),
    updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : Date.now(),
    name: row.name.trim(),
    eco: typeof row.eco === 'string' ? row.eco.trim() : '',
    summary: typeof row.summary === 'string' ? row.summary.trim() : '',
    color: row.color,
    tags,
    lines,
  }
}

export async function listManualOpenings(): Promise<ManualOpening[]> {
  const stored = await kvGet<unknown>(STORAGE_KEY, [])
  if (!Array.isArray(stored)) throw new ManualOpeningError('invalid-opening')
  return stored.map((row) => normalizeOpening(row, true)).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getManualOpening(id: string): Promise<ManualOpening | undefined> {
  return (await listManualOpenings()).find((opening) => opening.id === id)
}

export async function saveManualOpening(draft: ManualOpeningDraft): Promise<ManualOpening> {
  const openings = await listManualOpenings()
  const saved = normalizeOpening({ ...draft, id: draft.id ?? createId('opening'), updatedAt: Date.now() })
  await kvSet(STORAGE_KEY, [saved, ...openings.filter((opening) => opening.id !== saved.id)])
  return saved
}

export async function deleteManualOpening(id: string): Promise<void> {
  await db.transaction('rw', db.kv, db.srs, async () => {
    const stored = await db.kv.get(STORAGE_KEY)
    const openings = Array.isArray(stored?.value) ? stored.value.map((row) => normalizeOpening(row, true)) : []
    await db.kv.put({ id: STORAGE_KEY, updatedAt: stamp(), value: openings.filter((opening) => opening.id !== id) })
    const cards = await db.srs
      .where('kind')
      .equals('lesson')
      .filter((card) => card.openingId === id)
      .toArray()
    for (const card of cards) await db.srs.update(card.id, { updatedAt: stamp(), deleted: true })
  })
}

export function exportManualOpenings(openings: ManualOpening[]) {
  return JSON.stringify({
    format: MANUAL_OPENINGS_FORMAT,
    version: 1,
    openings,
  }, null, 2)
}

export function parseManualOpeningsBackup(value: unknown): ManualOpening[] {
  if (!value || typeof value !== 'object') throw new ManualOpeningError('invalid-backup')
  const backup = value as { format?: unknown; version?: unknown; openings?: unknown }
  if (backup.format !== MANUAL_OPENINGS_FORMAT || backup.version !== 1 || !Array.isArray(backup.openings)) {
    throw new ManualOpeningError('invalid-backup')
  }
  try {
    const openings = backup.openings.map((opening) => normalizeOpening(opening, true))
    if (new Set(openings.map((opening) => opening.id)).size !== openings.length) throw new ManualOpeningError('invalid-backup')
    return openings
  } catch {
    throw new ManualOpeningError('invalid-backup')
  }
}

export async function importManualOpenings(openings: ManualOpening[]): Promise<void> {
  const current = await listManualOpenings()
  const merged = new Map(current.map((opening) => [opening.id, opening]))
  for (const opening of openings) merged.set(opening.id, normalizeOpening(opening, true))
  await kvSet(STORAGE_KEY, [...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt))
}
