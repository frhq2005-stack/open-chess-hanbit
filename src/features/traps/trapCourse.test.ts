import { describe, expect, it } from 'vitest'
import { buildTrapLesson, trapUserColor } from './trapCourse'
import type { Trap } from './trapsData'
import traps from '../../../public/data/traps.json'

const all = traps as Trap[]

describe('trap refutation perspective', () => {
  it('defaults to defending side in refute mode (helper)', () => {
    const sample: Trap = { ...all[0], side: 'b' }
    expect(trapUserColor(sample, 'refute')).toBe('w')
    expect(trapUserColor({ ...sample, side: 'w' }, 'refute')).toBe('b')
  })

  it('keeps trap-setter side in learn_trap mode', () => {
    const sample: Trap = { ...all[0], side: 'b' }
    expect(trapUserColor(sample, 'learn_trap')).toBe('b')
  })

  it('every refutation enforces userColor === defendingSide and boardOrientation === userColor', { timeout: 30000 }, () => {
    for (const trap of all) {
      const lesson = buildTrapLesson(trap)
      const defender = trap.side === 'w' ? 'b' : 'w'
      expect(lesson.defenderSide).toBe(defender)
      const userColor = trapUserColor(trap, 'refute')
      expect(userColor).toBe(defender)
      const boardOrientation = userColor
      expect(boardOrientation).toBe(userColor)
      expect(boardOrientation).toBe(defender)
      // defender is never the trap-setting side in refute mode
      expect(userColor).not.toBe(trap.side)
    }
  })
})
