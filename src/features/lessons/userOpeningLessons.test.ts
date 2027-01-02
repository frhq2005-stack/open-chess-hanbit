import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ value: undefined as unknown, cards: [] as { id: string; refId: string; deleted?: boolean }[] }))

vi.mock('../../db/db', () => ({
  db: {
    transaction: async (_mode: string, _kv: unknown, _srs: unknown, operation: () => Promise<unknown>) => operation(),
    kv: {
      get: async () => storage.value === undefined ? undefined : { id: 'userOpeningLessons', value: storage.value },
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

import { deleteUserOpeningLesson, listUserOpeningLessons, saveUserOpeningLesson } from './userOpeningLessons'

const draft = {
  title: 'Italian plans',
  packId: 'italian',
  openingName: 'Italian Game',
  eco: 'C50',
  color: 'w' as const,
  chapterId: 'main',
  chapter: 'Main line',
  sans: ['e4', 'e5', 'Nf3'],
  notes: ['', 'Central control', 'Develop the knight'],
}

describe('personal opening lessons', () => {
  beforeEach(() => { storage.value = undefined; storage.cards = [] })

  it('saves, updates, lists, and deletes a user-created line without duplicates', async () => {
    const created = await saveUserOpeningLesson(draft)
    expect(created).toMatchObject(draft)
    const updated = await saveUserOpeningLesson({ ...draft, id: created.id, title: 'Italian ideas' })
    expect(updated.id).toBe(created.id)
    expect((await listUserOpeningLessons()).map((lesson) => lesson.title)).toEqual(['Italian ideas'])

    storage.cards = [{ id: `srs:lesson:${created.id}:0`, refId: `${created.id}:0` }]
    await deleteUserOpeningLesson(created.id)
    expect(await listUserOpeningLessons()).toEqual([])
    expect(storage.cards[0].deleted).toBe(true)
  })

  it('ignores malformed stored rows instead of exposing broken lessons', async () => {
    storage.value = [{ id: 'broken', title: 4 }, draft]
    await expect(listUserOpeningLessons()).resolves.toHaveLength(0)
  })
})
