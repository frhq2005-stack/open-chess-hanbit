import { describe, expect, it } from 'vitest'
import { COACH_BANNED_FILLER, assertSimpleCoachText, explainMoveSimple, explainPlanSimple, formatCoachText, hasRawNotation, isBannedCoachText } from './coachExplain'

describe('coachExplain (Simple Words mode)', () => {
  it('hard-bans robotic filler lines', () => {
    for (const bad of COACH_BANNED_FILLER) {
      expect(isBannedCoachText(bad)).toBe(true)
      expect(() => assertSimpleCoachText(bad)).toThrow()
    }
    expect(isBannedCoachText('The opponent is playing a move...')).toBe(true)
    expect(isBannedCoachText('Good move.')).toBe(true)
    expect(isBannedCoachText('White to move')).toBe(true)
  })

  it('rejects coordinate/SAN-only prompts in simple words mode', () => {
    expect(hasRawNotation('Nf3')).toBe(true)
    expect(hasRawNotation('Qb6+')).toBe(true)
    expect(hasRawNotation('e4')).toBe(true)
    expect(() => assertSimpleCoachText('Play Nf3 now.')).toThrow()
    expect(() => assertSimpleCoachText('Qb6+ is best.')).toThrow()
  })

  it('produces simple, idea-first explanations', () => {
    const ex = explainMoveSimple('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e4')
    expect(ex.text.length).toBeGreaterThan(10)
    expect(isBannedCoachText(ex.text)).toBe(false)
    expect(hasRawNotation(ex.text)).toBe(false)

    const danger = explainPlanSimple({ danger: 'trap' })
    expect(danger.mood).toBe('alert')
    expect(isBannedCoachText(danger.text)).toBe(false)
    expect(hasRawNotation(danger.text)).toBe(false)
  })

  it('formats notation out in simple mode', () => {
    expect(formatCoachText('Play Nf3 and O-O', 'simple').toLowerCase()).not.toContain('nf3')
    expect(formatCoachText('Play Nf3 and O-O', 'simple').toLowerCase()).toContain('castle')
  })
})
