import { Chess } from 'chess.js'
import { decodePolyglotMove, findBookMoves, parsePolyglotBook, polyglotHash, type PolyglotEntry } from './polyglot'

export interface BookMove {
  san: string
  uci: string
  weight: number
}

let cache: Promise<PolyglotEntry[]> | null = null

async function loadBook(): Promise<PolyglotEntry[]> {
  cache ??= (async () => {
    try {
      const mRes = await fetch(`${import.meta.env.BASE_URL}data/books/manifest.json`)
      if (!mRes.ok) return []
      const manifest = (await mRes.json()) as { books?: { file: string }[] }
      const books = manifest.books ?? []
      const all: PolyglotEntry[] = []
      for (const b of books) {
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}${b.file.replace(/^\//, '')}`)
          if (!res.ok) continue
          all.push(...parsePolyglotBook(await res.arrayBuffer()))
        } catch {
          // ignore single book failure
        }
      }
      // if multiple books merged, keep sorted
      if (books.length > 1) all.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.move - b.move))
      return all
    } catch {
      cache = null
      return []
    }
  })()
  return cache
}

export async function polyglotBookMoves(fen: string): Promise<BookMove[]> {
  const entries = await loadBook()
  if (entries.length === 0) return []
  const key = polyglotHash(fen)
  const matches = findBookMoves(entries, key)
  if (matches.length === 0) return []
  const g = new Chess(fen)
  const out: BookMove[] = []
  for (const e of matches) {
    const d = decodePolyglotMove(e.move)
    try {
      const move = g.move({ from: d.from, to: d.to, promotion: d.promotion })
      if (!move) continue
      // undo by reconstructing (Chess move mutated)
      g.undo()
      out.push({ san: move.san, uci: move.from + move.to + (move.promotion ?? ''), weight: e.weight })
    } catch {
      // illegal for this position (polyglot castling encoding edge) - ignore
    }
  }
  return out.sort((a, b) => b.weight - a.weight)
}

export async function polyglotBookChecker(): Promise<(fen: string) => boolean> {
  const entries = await loadBook()
  return (fen: string) => {
    if (entries.length === 0) return false
    return findBookMoves(entries, polyglotHash(fen)).length > 0
  }
}
