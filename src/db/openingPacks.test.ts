import { describe, expect, it } from 'vitest'
import { db, SYNC_TABLES } from './db'

describe('opening pack schema', () => {
  it('upgrades through v5 with additive stores', () => {
    expect(db.verno).toBe(5)
    const names = db.tables.map((t) => t.name)
    expect(names).toEqual(expect.arrayContaining(['games', 'puzzleAttempts', 'repertoire', 'lessonProgress', 'kv', 'clones', 'openingPacks', 'srs']))
    const table = db.tables.find((t) => t.name === 'openingPacks')!
    expect(table.schema.primKey.name).toBe('id')
    expect(table.schema.indexes.map((i) => i.name)).toEqual(expect.arrayContaining(['version', 'installedAt']))
  })

  it('keeps downloaded courses out of the sync engine', () => {
    expect(SYNC_TABLES).not.toContain('openingPacks')
  })
})
