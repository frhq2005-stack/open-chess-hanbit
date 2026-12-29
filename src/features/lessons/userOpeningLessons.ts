import { db, kvGet, kvSet } from '../../db/db'
import { stamp } from '../../db/stamp'
import type { PackColor } from '../openings/packCatalog'

const STORAGE_KEY = 'userOpeningLessons'

export interface UserOpeningLesson {
  id: string
  updatedAt: number
  title: string
  packId: string
  openingName: string
  eco: string
  color: PackColor
  chapterId: string
  chapter: string
  sans: string[]
  notes: string[]
}

export type UserOpeningLessonDraft = Omit<UserOpeningLesson, 'id' | 'updatedAt'> & { id?: string }

function isLesson(value: unknown): value is UserOpeningLesson {
  if (!value || typeof value !== 'object') return false
  const row = value as Partial<UserOpeningLesson>
  return typeof row.id === 'string'
    && typeof row.updatedAt === 'number'
    && typeof row.title === 'string'
    && typeof row.packId === 'string'
    && typeof row.openingName === 'string'
    && typeof row.eco === 'string'
    && (row.color === 'w' || row.color === 'b')
    && typeof row.chapterId === 'string'
    && typeof row.chapter === 'string'
    && Array.isArray(row.sans) && row.sans.every((move) => typeof move === 'string')
    && Array.isArray(row.notes) && row.notes.every((note) => typeof note === 'string')
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `lesson-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export async function listUserOpeningLessons(): Promise<UserOpeningLesson[]> {
  const stored = await kvGet<unknown>(STORAGE_KEY, [])
  if (!Array.isArray(stored)) return []
  return stored.filter(isLesson).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getUserOpeningLesson(id: string): Promise<UserOpeningLesson | undefined> {
  return (await listUserOpeningLessons()).find((lesson) => lesson.id === id)
}

export async function saveUserOpeningLesson(draft: UserOpeningLessonDraft): Promise<UserOpeningLesson> {
  const lessons = await listUserOpeningLessons()
  const id = draft.id ?? createId()
  const saved: UserOpeningLesson = { ...draft, id, updatedAt: Date.now() }
  await kvSet(STORAGE_KEY, [saved, ...lessons.filter((lesson) => lesson.id !== id)])
  return saved
}

export async function deleteUserOpeningLesson(id: string): Promise<void> {
  await db.transaction('rw', db.kv, db.srs, async () => {
    const stored = await db.kv.get(STORAGE_KEY)
    const lessons = Array.isArray(stored?.value) ? stored.value.filter(isLesson) : []
    await db.kv.put({
      id: STORAGE_KEY,
      updatedAt: stamp(),
      value: lessons.filter((lesson) => lesson.id !== id),
    })
    const cards = await db.srs
      .where('kind')
      .equals('lesson')
      .filter((card) => card.refId.startsWith(`${id}:`))
      .toArray()
    for (const card of cards) await db.srs.update(card.id, { updatedAt: stamp(), deleted: true })
  })
}
