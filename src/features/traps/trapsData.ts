import { Chess } from 'chess.js'

export type TrapSide = 'w' | 'b'

export type TrapStyle = 'solid' | 'balanced' | 'positional' | 'sharp' | 'aggressive'

export interface Trap {
  id: string
  name: string
  eco: string
  opening: string
  openingSlug: string
  level: string
  side: TrapSide
  result: string
  materialDelta: string
  pgn: string
  criticalPly: number
  criticalMove: string
  criticalAnnotation: string
  refutationMove: string
  why: string
  refutation: string
  patterns: string[]
  popularity: number
  style?: TrapStyle
  riskScore?: number
  beginnerFit?: boolean
}

export interface TrapGroup {
  key: string
  opening: string
  eco: string
  traps: Trap[]
}

export async function loadTraps(): Promise<Trap[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/traps.json`)
  if (!res.ok) throw new Error(`traps: ${res.status}`)
  const data = (await res.json()) as unknown
  if (!Array.isArray(data)) throw new Error('traps: not a list')
  return data as Trap[]
}

export function groupTraps(traps: Trap[]): TrapGroup[] {
  const map = new Map<string, TrapGroup>()
  for (const trap of traps) {
    const key = trap.openingSlug || trap.opening || trap.eco || 'other'
    const group = map.get(key) ?? { key, opening: trap.opening || trap.eco || key, eco: trap.eco, traps: [] }
    group.traps.push(trap)
    map.set(key, group)
  }
  return [...map.values()]
    .map((g) => ({ ...g, traps: [...g.traps].sort((a, b) => b.popularity - a.popularity || a.name.localeCompare(b.name)) }))
    .sort((a, b) => b.traps.length - a.traps.length || a.opening.localeCompare(b.opening))
}

export function filterTrapGroups(groups: TrapGroup[], query: string): TrapGroup[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups
    .map((g) => ({
      ...g,
      traps: g.traps.filter((t) =>
        [t.name, t.opening, t.eco, t.why ?? '', t.refutation ?? '', ...t.patterns].some((v) => v.toLowerCase().includes(q)),
      ),
    }))
    .filter((g) => g.traps.length > 0)
}

function normalizeName(value: string): string {
  return value
    .split(':')[0]
    .split('(')[0]
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/\bdefence\b/g, 'defense')
    .replace(/\bthe\b/g, ' ')
    .replace(/[^a-z0-9']+/g, ' ')
    .trim()
}

export function trapsForOpening(traps: Trap[], openingName: string): Trap[] {
  const n = normalizeName(openingName)
  if (!n) return []
  return traps
    .filter((t) => {
      const o = normalizeName(t.opening)
      return o === n || o.startsWith(`${n} `)
    })
    .sort((a, b) => b.popularity - a.popularity)
}

export function trapsForOpeningSide(traps: Trap[], openingName: string, side: TrapSide): Trap[] {
  return trapsForOpening(traps, openingName).filter((t) => t.side === side)
}

export function trapMoves(trap: Trap): string[] {
  const game = new Chess()
  game.loadPgn(trap.pgn)
  return game.history()
}
