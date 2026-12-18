import { describe, expect, it } from 'vitest'
import { BRUSHES } from './brushes'

describe('arrow brushes', () => {
  it('draws suggestions in neon green and threats in neon pink', () => {
    expect(BRUSHES.green.color).toBe('#39FF88')
    expect(BRUSHES.red.color).toBe('#FF4FD8')
  })

  it('gives every brush its own key', () => {
    const keys = Object.values(BRUSHES).map((b) => b.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
