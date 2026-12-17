import { db, type OpeningPackRow } from './db'

export async function installedPack(id: string): Promise<OpeningPackRow | undefined> {
  return db.openingPacks.get(id)
}

export async function installedPacks(): Promise<OpeningPackRow[]> {
  return db.openingPacks.toArray()
}

/** Installing a newer course replaces only its own row; practice history lives in `repertoire`. */
export async function markPackInstalled(id: string, version: number) {
  const row: OpeningPackRow = { id, version, installedAt: Date.now() }
  await db.openingPacks.put(row)
  return row
}

export async function removeInstalledPack(id: string) {
  await db.openingPacks.delete(id)
}
