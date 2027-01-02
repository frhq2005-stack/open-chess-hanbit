import { describe, expect, it } from 'vitest'
import { SYNC_TABLES, type SyncTable } from '../db/db'
import { buildSnapshot, canonicalize, isSameSnapshot, keepNewest, missingData, snapshotChecksum } from './snapshots'
import type { SnapshotData } from './snapshots'

const zeroCounts = (): Record<SyncTable, number> => ({ games: 0, puzzleAttempts: 0, repertoire: 0, lessonProgress: 0, kv: 0, srs: 0 })

const row = (id: string) => ({ id, updatedAt: 1, deleted: false })

const data = {} as SnapshotData
for (const name of SYNC_TABLES) data[name] = [row(`${name}-1`), row(`${name}-2`)]

describe('canonicalize', () => {
  it('sorts object keys', () => {
    expect(canonicalize({ b: 1, a: 2 })).toBe('{"a":2,"b":1}')
  })
  it('keeps arrays in order', () => {
    expect(canonicalize([3, 1, 2])).toBe('[3,1,2]')
  })
})

describe('buildSnapshot', () => {
  it('counts the rows and checksums schema version, counts and data', () => {
    const s = buildSnapshot(data, 4)
    expect(s.schemaVersion).toBe(4)
    for (const name of SYNC_TABLES) expect(s.counts[name]).toBe(2)
    expect(s.sha256).toBe(snapshotChecksum(s))
  })
  it('marks deleted rows as absent', () => {
    const d = { ...data, [SYNC_TABLES[0]]: data[SYNC_TABLES[0]].slice(0, 1) }
    const s = buildSnapshot(d, 1)
    expect(s.counts[SYNC_TABLES[0]]).toBe(1)
  })
})

describe('isSameSnapshot', () => {
  it('is true for equal snapshots', () => {
    const a = buildSnapshot(data, 1)
    const b = buildSnapshot(data, 1)
    expect(isSameSnapshot(a, b)).toBe(true)
  })
  it('is false when a row differs', () => {
    const b = buildSnapshot({ ...data, [SYNC_TABLES[0]]: data[SYNC_TABLES[0]].slice(0, 1) }, 1)
    expect(isSameSnapshot(buildSnapshot(data, 1), b)).toBe(false)
  })
})

describe('keepNewest', () => {
  it('keeps the newest names', () => {
    expect(keepNewest(['a', 'b', 'c', 'd'], 3)).toEqual(['b', 'c', 'd'])
    expect(keepNewest(['a'], 3)).toEqual(['a'])
  })
})

describe('missingData', () => {
  it('is missing when the database is empty but the marker says it was not', () => {
    const r = missingData(zeroCounts(), { games: 3 }, false)
    expect(r.missing).toBe(true)
  })
  it('is not missing when the database has rows', () => {
    expect(missingData({ ...zeroCounts(), games: 1 }, { games: 3 }, false).missing).toBe(false)
  })
  it('is not missing when the user chose reset', () => {
    const r = missingData(zeroCounts(), { games: 3 }, true)
    expect(r.missing).toBe(false)
  })
})
