import { describe, expect, it } from 'vitest'
import { db, SYNC_TABLES } from './db'

describe('opening pack schema', () => {
  it('upgrades to v4 with an additive store', () => {
    expect(db.verno).toBe(4)
    const names = db.tables.map((t) => t.name)
    expect(names).toEqual(expect.arrayContaining(['games', 'puzzleAttempts', 'repertoire', 'lessonProgress', 'kv', 'clones', 'openingPacks']))
    const table = db.tables.find((t) => t.name === 'openingPacks')!
    expect(table.schema.primKey.name).toBe('id')
    expect(table.schema.indexes.map((i) => i.name)).toEqual(expect.arrayContaining(['version', 'installedAt']))
  })

  it('keeps downloaded courses out of the sync engine', () => {
    expect(SYNC_TABLES).not.toContain('openingPacks')
  })
})
