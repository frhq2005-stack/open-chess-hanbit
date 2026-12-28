export type MiddlegamePuzzle = {
  id: string
  opening: string
  side: 'w' | 'b'
  fen: string
  moves: string[]
  rating: number
  themes: string[]
}

type PuzzleMap = Record<string, MiddlegamePuzzle[]>

let middlegameCache: Promise<PuzzleMap> | null = null
let endgameCache: Promise<PuzzleMap> | null = null

export function loadMiddlegame(): Promise<PuzzleMap> {
  return (middlegameCache ??= fetch(`${import.meta.env.BASE_URL}data/middlegame-puzzles.json`)
    .then((r) => (r.ok ? (r.json() as Promise<PuzzleMap>) : ({} as PuzzleMap)))
    .catch(() => {
      middlegameCache = null
      return {} as PuzzleMap
    }))
}

export function puzzlesForOpening(map: PuzzleMap, opening: string): MiddlegamePuzzle[] {
  return map[opening] ?? []
}

export function loadEndgamePuzzles(): Promise<PuzzleMap> {
  return (endgameCache ??= fetch(`${import.meta.env.BASE_URL}data/endgame-puzzles.json`)
    .then((r) => (r.ok ? (r.json() as Promise<PuzzleMap>) : ({} as PuzzleMap)))
    .catch(() => {
      endgameCache = null
      return {} as PuzzleMap
    }))
}
