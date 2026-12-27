import { describe, expect, it } from 'vitest'
import { knightArrowPath } from './arrowPath'

// 16 knight-move cases: 8 directions from (4,4), plus 8 from a different origin to cover both orientations/parities.
const cases: Array<[number, number, number, number, string]> = [
  // from (4,4) - 8 directions
  [4, 4, 6, 5, 'M4,4 L6,4 L6,5'],   // +2,+1 right then down
  [4, 4, 6, 3, 'M4,4 L6,4 L6,3'],   // +2,-1 right then up
  [4, 4, 2, 5, 'M4,4 L2,4 L2,5'],   // -2,+1
  [4, 4, 2, 3, 'M4,4 L2,4 L2,3'],   // -2,-1
  [4, 4, 5, 6, 'M4,4 L4,6 L5,6'],   // +1,+2 down then right
  [4, 4, 5, 2, 'M4,4 L4,2 L5,2'],   // +1,-2 up then right
  [4, 4, 3, 6, 'M4,4 L4,6 L3,6'],   // -1,+2
  [4, 4, 3, 2, 'M4,4 L4,2 L3,2'],   // -1,-2
  // from (1,1) - 8 directions (different origin, exercises margin/sign on other coords)
  [1, 1, 3, 2, 'M1,1 L3,1 L3,2'],
  [1, 1, 3, 0, 'M1,1 L3,1 L3,0'],
  [1, 1, -1, 2, 'M1,1 L-1,1 L-1,2'],
  [1, 1, -1, 0, 'M1,1 L-1,1 L-1,0'],
  [1, 1, 2, 3, 'M1,1 L1,3 L2,3'],
  [1, 1, 2, -1, 'M1,1 L1,-1 L2,-1'],
  [1, 1, 0, 3, 'M1,1 L1,3 L0,3'],
  [1, 1, 0, -1, 'M1,1 L1,-1 L0,-1'],
]

describe('knightArrowPath', () => {
  it('returns an L path for all 16 knight-move cases (long leg first)', () => {
    for (const [x1, y1, x2, y2, expected] of cases) {
      expect(knightArrowPath(x1, y1, x2, y2)).toBe(expected)
    }
  })

  it('returns null for straight and diagonal moves', () => {
    expect(knightArrowPath(0, 0, 0, 3)).toBeNull() // vertical
    expect(knightArrowPath(0, 0, 3, 0)).toBeNull() // horizontal
    expect(knightArrowPath(0, 0, 3, 3)).toBeNull() // diagonal
    expect(knightArrowPath(0, 0, 1, 1)).toBeNull() // king-like
  })

  it('preserves chessground end margin when target is not at integer center', () => {
    // target offset by margin 0.2 (like chessground does)
    const p = knightArrowPath(0, 0, 2, 0.8)
    // margin = hypot(0+2-2, 0+1-0.8) = hypot(0,0.2)=0.2, horizontalFirst, ex=2, ey=1-0.2=0.8
    expect(p).toBe('M0,0 L2,0 L2,0.8')
  })
})
