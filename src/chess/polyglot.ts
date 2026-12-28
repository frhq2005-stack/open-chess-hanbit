import { POLYGLOT_RANDOM_ARRAY } from './polyglotRandom'

/**
 * Polyglot opening book helpers.
 * - Move encoding matches Polyglot spec (16-bit): toFile 0-2, toRank 3-5, fromFile 6-8, fromRank 9-11, promo 12-14.
 * - Zobrist hashing follows Polyglot random tables.
 * - Book lookup is binary search over 16-byte big-endian entries sorted by key.
 *
 * Reference: http://hgm.nubati.net/book_format.html
 */

export interface PolyglotEntry {
  key: bigint
  move: number
  weight: number
  learn: number
}

export interface DecodedMove {
  from: string
  to: string
  promotion?: 'n' | 'b' | 'r' | 'q'
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const PROMO = [undefined, 'n', 'b', 'r', 'q'] as const

export function encodePolyglotMove(from: string, to: string, promotion?: string): number {
  const fromFile = FILES.indexOf(from[0])
  const fromRank = Number(from[1]) - 1
  const toFile = FILES.indexOf(to[0])
  const toRank = Number(to[1]) - 1
  const promo = promotion ? ({ n: 1, b: 2, r: 3, q: 4 } as Record<string, number>)[promotion.toLowerCase()] ?? 0 : 0
  return toFile | (toRank << 3) | (fromFile << 6) | (fromRank << 9) | (promo << 12)
}

export function decodePolyglotMove(move: number): DecodedMove {
  const toFile = move & 0x7
  const toRank = (move >> 3) & 0x7
  const fromFile = (move >> 6) & 0x7
  const fromRank = (move >> 9) & 0x7
  const promo = (move >> 12) & 0x7
  const promotion = PROMO[promo]
  return {
    from: `${FILES[fromFile]}${fromRank + 1}`,
    to: `${FILES[toFile]}${toRank + 1}`,
    ...(promotion ? { promotion } : {}),
  }
}

export function parsePolyglotBook(buffer: ArrayBuffer): PolyglotEntry[] {
  const view = new DataView(buffer)
  const count = Math.floor(buffer.byteLength / 16)
  const entries: PolyglotEntry[] = new Array(count)
  for (let i = 0; i < count; i++) {
    const o = i * 16
    const hi = BigInt(view.getUint32(o, false))
    const lo = BigInt(view.getUint32(o + 4, false))
    entries[i] = {
      key: (hi << 32n) | lo,
      move: view.getUint16(o + 8, false),
      weight: view.getUint16(o + 10, false),
      learn: view.getUint32(o + 12, false),
    }
  }
  return entries
}

/** Binary search over sorted Polyglot entries. Returns all entries matching key. */
export function findBookMoves(entries: PolyglotEntry[], key: bigint): PolyglotEntry[] {
  let lo = 0
  let hi = entries.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const k = entries[mid].key
    if (k === key) { found = mid; break }
    if (k < key) lo = mid + 1
    else hi = mid - 1
  }
  if (found === -1) return []
  let left = found
  while (left > 0 && entries[left - 1].key === key) left--
  let right = found
  while (right + 1 < entries.length && entries[right + 1].key === key) right++
  return entries.slice(left, right + 1)
}

export function pickWeightedMove(entries: PolyglotEntry[], random = Math.random): PolyglotEntry | null {
  if (entries.length === 0) return null
  const total = entries.reduce((s, e) => s + e.weight, 0)
  if (total <= 0) return entries[0]
  let r = random() * total
  for (const e of entries) {
    r -= e.weight
    if (r < 0) return e
  }
  return entries[entries.length - 1]
}

const PIECE_INDEX: Record<string, number> = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 }
const FILE_TO_IDX: Record<string, number> = { a:0,b:1,c:2,d:3,e:4,f:5,g:6,h:7 }

function pieceRandom(piece: string, file: number, rank: number): bigint {
  // rank 0 = 1st rank (a1), file 0 = a
  const isWhite = piece === piece.toUpperCase()
  const kind = PIECE_INDEX[piece.toLowerCase()]
  // Polyglot: black pawn=0, white pawn=1, ..., black king=10, white king=11
  const offset = 64 * (2 * kind + (isWhite ? 1 : 0)) + 8 * rank + file
  return POLYGLOT_RANDOM_ARRAY[offset]
}

function hasLegalEpCapture(fen: string): boolean {
  const parts = fen.trim().split(/\s+/)
  const turn = parts[1] || 'w'
  const ep = parts[3] || '-'
  if (ep === '-' || ep.length !== 2) return false
  const file = FILE_TO_IDX[ep[0]]
  const rank = Number(ep[1]) - 1
  if (file === undefined || Number.isNaN(rank)) return false
  const board = fenBoard(fen)
  // ep square is the square behind the pawn that just moved two squares.
  // white can capture en passant if white pawns are on rank+? Actually:
  // if white to move, ep is on rank 5 (index 5) and white pawns must be on rank 4 adjacent.
  // if black to move, ep is on rank 2 (index 2) and black pawns must be on rank 3 adjacent.
  if (turn === 'w') {
    if (rank !== 5) return false
    const fromRank = 4
    const pawn = 'P'
    const left = file > 0 ? board[fromRank]?.[file - 1] : null
    const right = file < 7 ? board[fromRank]?.[file + 1] : null
    return left === pawn || right === pawn
  } else {
    if (rank !== 2) return false
    const fromRank = 3
    const pawn = 'p'
    const left = file > 0 ? board[fromRank]?.[file - 1] : null
    const right = file < 7 ? board[fromRank]?.[file + 1] : null
    return left === pawn || right === pawn
  }
}

function fenBoard(fen: string): (string | null)[][] {
  const placement = fen.trim().split(/\s+/)[0]
  const rows = placement.split('/')
  const board: (string | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null))
  // FEN ranks 8..1 top to bottom
  for (let fenRank = 0; fenRank < 8; fenRank++) {
    const rank = 7 - fenRank
    let file = 0
    for (const ch of rows[fenRank] || '') {
      if (/[1-8]/.test(ch)) { file += Number(ch); continue }
      if (file < 8) board[rank][file] = ch
      file++
    }
  }
  return board
}

/** Compute Polyglot Zobrist hash for a FEN position. */
export function polyglotHash(fen: string): bigint {
  const parts = fen.trim().split(/\s+/)
  const turn = parts[1] || 'w'
  const castling = parts[2] || '-'
  const ep = parts[3] || '-'
  const board = fenBoard(fen)
  let h = 0n
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const piece = board[rank][file]
      if (piece) h ^= pieceRandom(piece, file, rank)
    }
  }
  if (castling.includes('K')) h ^= POLYGLOT_RANDOM_ARRAY[768]
  if (castling.includes('Q')) h ^= POLYGLOT_RANDOM_ARRAY[769]
  if (castling.includes('k')) h ^= POLYGLOT_RANDOM_ARRAY[770]
  if (castling.includes('q')) h ^= POLYGLOT_RANDOM_ARRAY[771]
  if (ep !== '-' && hasLegalEpCapture(fen)) {
    const file = FILE_TO_IDX[ep[0]]
    if (file !== undefined) h ^= POLYGLOT_RANDOM_ARRAY[772 + file]
  }
  if (turn === 'w') h ^= POLYGLOT_RANDOM_ARRAY[780]
  return h
}

