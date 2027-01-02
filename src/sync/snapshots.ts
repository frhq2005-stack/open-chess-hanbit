import { createHash } from 'node:crypto'
import { db, SYNC_TABLES } from '../db/db'
import type { SyncRow } from '../db/db'

/** The rows of every sync table, for one snapshot. */
export type SnapshotData = Record<(typeof SYNC_TABLES)[number], SyncRow[]>

/** One on-disk snapshot: schema version, row counts, SHA-256 and the rows. */
export interface Snapshot {
  schemaVersion: number
  counts: Record<(typeof SYNC_TABLES)[number], number>
  sha256: string
  data: SnapshotData
}

/** Canonical JSON: object keys sorted, so the checksum does not depend on key order. */
export function canonicalize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

/** The checksum of a snapshot: over schema version, counts and rows. */
export function snapshotChecksum(s: Snapshot): string {
  return sha256Hex(canonicalize({ schemaVersion: s.schemaVersion, counts: s.counts, data: s.data }))
}

/**
 * Build a snapshot from the live rows. Counts are the non-deleted rows per table.
 * The snapshot's sha256 is the checksum of schema version, counts and data.
 */
export function buildSnapshot(data: SnapshotData, schemaVersion: number): Snapshot {
  const counts = {} as Snapshot['counts']
  for (const name of SYNC_TABLES) counts[name] = data[name]?.length ?? 0
  const s: Snapshot = { schemaVersion, counts, sha256: '', data }
  s.sha256 = snapshotChecksum(s)
  return s
}

/** Two snapshots are the same when their checksums match (unchanged means identical data). */
export function isSameSnapshot(a: Snapshot, b: Snapshot): boolean {
  return a.sha256 === b.sha256
}

/**
 * The newest `keep` snapshot file names from the list. `planRetention`.
 */
export function keepNewest(names: string[], keep: number): string[] {
  return [...names].sort().slice(-keep)
}

/**
 * Empty guard: the install marker (Preferences) holds the last counts. If the database is
 * empty but the marker says it was not, and the user did not choose reset, the data looks missing.
 */
export function missingData(
  dbCounts: Record<(typeof SYNC_TABLES)[number], number>,
  marker: Record<string, unknown>,
  userReset: boolean,
): { missing: boolean; reason: string } {
  if (userReset) return { missing: false, reason: 'reset' }
  let markerTotal = 0
  for (const v of Object.values(marker)) {
    if (typeof v === 'number') markerTotal += v
  }
  let dbTotal = 0
  for (const v of Object.values(dbCounts)) dbTotal += v
  if (dbTotal > 0) return { missing: false, reason: 'database-not-empty' }
  if (markerTotal > 0) return { missing: true, reason: 'database-empty-but-marker-set' }
  return { missing: false, reason: 'no-marker' }
}

function table(name: (typeof SYNC_TABLES)[number]) {
  return db[name] as unknown as { filter: (f: (r: SyncRow) => boolean) => { toArray: () => Promise<SyncRow[]> } }
}

/** Collect the live non-deleted rows of every sync table, for a snapshot after a session. */
export async function collectSnapshot(): Promise<Snapshot> {
  const data = {} as SnapshotData
  for (const name of SYNC_TABLES) {
    data[name] = await table(name).filter((r) => !r.deleted).toArray()
  }
  return buildSnapshot(data, db.verno)
}
