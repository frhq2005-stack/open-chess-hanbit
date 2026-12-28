import { describe, expect, it } from 'vitest'
import { decodePolyglotMove, encodePolyglotMove, findBookMoves, parsePolyglotBook, pickWeightedMove, polyglotHash } from './polyglot'
import type { PolyglotEntry } from './polyglot'

describe('polyglot', () => {
  it('encodes e2e4 as 0x031C', () => {
    expect(encodePolyglotMove('e2', 'e4')).toBe(0x031C)
  })

  it('decodes 0x031C as e2e4', () => {
    expect(decodePolyglotMove(0x031C)).toEqual({ from: 'e2', to: 'e4' })
  })

  it('round-trips promotion moves', () => {
    const m = encodePolyglotMove('e7', 'e8', 'q')
    expect(decodePolyglotMove(m)).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
  })

  it('hashes starting position to known polyglot key', () => {
    // Known polyglot hash for starting position
    expect(polyglotHash('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(0x463b96181691fc9cn)
  })

  it('transposition gives same hash (c4 e6 d4 Nf6 == d4 Nf6 c4 e6)', () => {
    // position after 1.c4 e6 2.d4 Nf6
    const a = polyglotHash('rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 1 3')
    // position after 1.d4 Nf6 2.c4 e6
    const b = polyglotHash('rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 1 3')
    expect(a).toBe(b)
  })

  it('binary search finds matching key', () => {
    const entries: PolyglotEntry[] = [
      { key: 1n, move: 1, weight: 1, learn: 0 },
      { key: 5n, move: 2, weight: 2, learn: 0 },
      { key: 5n, move: 3, weight: 3, learn: 0 },
      { key: 9n, move: 4, weight: 4, learn: 0 },
    ]
    expect(findBookMoves(entries, 5n).map((e) => e.move)).toEqual([2, 3])
    expect(findBookMoves(entries, 7n)).toEqual([])
  })

  it('picks weighted move deterministically', () => {
    const entries: PolyglotEntry[] = [
      { key: 1n, move: 10, weight: 1, learn: 0 },
      { key: 1n, move: 20, weight: 3, learn: 0 },
    ]
    expect(pickWeightedMove(entries, () => 0.0)?.move).toBe(10)
    expect(pickWeightedMove(entries, () => 0.9)?.move).toBe(20)
  })

  it('parses 16-byte big-endian entries', () => {
    const buf = new ArrayBuffer(16)
    const view = new DataView(buf)
    // key = 0x0000000000000005
    view.setUint32(0, 0, false)
    view.setUint32(4, 5, false)
    view.setUint16(8, 0x031C, false) // e2e4
    view.setUint16(10, 100, false)
    view.setUint32(12, 0, false)
    const entries = parsePolyglotBook(buf)
    expect(entries).toHaveLength(1)
    expect(entries[0].key).toBe(5n)
    expect(entries[0].move).toBe(0x031C)
    expect(entries[0].weight).toBe(100)
  })
})
