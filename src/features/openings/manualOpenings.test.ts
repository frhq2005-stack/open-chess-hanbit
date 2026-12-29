import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({
  value: undefined as unknown,
  cards: [] as { id: string; refId: string; openingId?: string; deleted?: boolean }[],
}))

vi.mock('../../db/db', () => ({
  db: {
    transaction: async (_mode: string, _kv: unknown, _srs: unknown, operation: () => Promise<unknown>) => operation(),
    kv: {
      get: async () => storage.value === undefined ? undefined : { id: 'manualOpenings', value: storage.value },
      put: async (row: { value: unknown }) => { storage.value = row.value },
    },
    srs: {
      where: () => ({
        equals: () => ({
          filter: (predicate: (card: (typeof storage.cards)[number]) => boolean) => ({
            toArray: async () => storage.cards.filter(predicate),
          }),
        }),
      }),
      update: async (id: string, patch: { deleted?: boolean }) => {
        const row = storage.cards.find((card) => card.id === id)
        if (row) Object.assign(row, patch)
      },
    },
  },
  kvGet: async (_id: string, fallback: unknown) => storage.value === undefined ? fallback : storage.value,
  kvSet: async (_id: string, value: unknown) => { storage.value = value },
}))

import {
  deleteManualOpening,
  buildManualOpeningTree,
  exportManualOpenings,
  importManualOpenings,
  listManualOpenings,
  MANUAL_OPENINGS_FORMAT,
  parseManualLine,
  parseManualOpeningsBackup,
  saveManualOpening,
} from './manualOpenings'

const draft = {
  name: 'Italian Game',
  eco: 'C50',
  summary: 'Develop quickly and prepare for the center.',
  color: 'w' as const,
  lines: [
    { kind: 'main' as const, label: 'Classical setup', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4', notes: ['', 'Meet the center.', 'Develop the knight.', ''] },
    { kind: 'variation' as const, label: 'Ruy Lopez', pgn: 'e4 e5 Nf3 Nc6 Bb5', notes: [] },
  ],
}

describe('manual openings', () => {
  beforeEach(() => { storage.value = undefined; storage.cards = [] })

  it('validates legal SAN, saves multiple lines and updates without duplicates', async () => {
    expect(parseManualLine('1. e4 e5 2. Nf3 Nc6')).toEqual(['e4', 'e5', 'Nf3', 'Nc6'])
    const created = await saveManualOpening(draft)
    expect(created.lines[0].pgn).toBe('1. e4 e5 2. Nf3 Nc6 3. Bc4')
    expect(created.lines[0].notes).toHaveLength(5)
    expect(created.lines).toHaveLength(2)
    const tree = buildManualOpeningTree(created.lines)
    expect(tree.map((node) => node.san)).toEqual(['e4'])
    expect(tree[0].children?.[0].children?.[0].children?.[0].children?.map((node) => node.san)).toEqual(['Bc4', 'Bb5'])
    const updated = await saveManualOpening({ ...draft, id: created.id, name: 'Italian plans' })
    expect(updated.id).toBe(created.id)
    await expect(listManualOpenings()).resolves.toHaveLength(1)
  })

  it('rejects empty and illegal move lines', async () => {
    expect(() => parseManualLine('')).toThrow()
    expect(() => parseManualLine('e4 e5 2. Kf3')).toThrow()
    await expect(saveManualOpening({ ...draft, lines: [{ ...draft.lines[0], pgn: 'e4 e5 2. Kf3' }] })).rejects.toThrow()
  })

  it('round-trips an export and merges imported openings by id', async () => {
    const opening = await saveManualOpening(draft)
    const backup = JSON.parse(exportManualOpenings([opening])) as unknown
    expect(backup).toMatchObject({ format: MANUAL_OPENINGS_FORMAT, version: 1 })
    const parsed = parseManualOpeningsBackup(backup)
    await importManualOpenings(parsed)
    expect(await listManualOpenings()).toEqual([opening])
    expect(() => parseManualOpeningsBackup({ format: 'other', version: 1, openings: [] })).toThrow()
  })

  it('removes the opening and tombstones its associated FSRS cards', async () => {
    const opening = await saveManualOpening(draft)
    storage.cards = [
      { id: 'card:one', refId: `${opening.id}:line:step`, openingId: opening.id },
      { id: 'card:other', refId: 'other:line:step', openingId: 'other' },
    ]
    await deleteManualOpening(opening.id)
    expect(await listManualOpenings()).toEqual([])
    expect(storage.cards.map((card) => card.deleted)).toEqual([true, undefined])
  })
})
