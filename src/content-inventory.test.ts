import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { VARIANTS } from './features/variants/catalog'
import { BOTS } from './features/play/bots'
import { CHALLENGES } from './features/play/challenges'
import { BRUSHES } from './board/brushes'

/** Count the puzzles in the rating files (public/data/puzzles/*.json, index.json excluded). */
function countPuzzles(): number {
  const dir = resolve('public/data/puzzles')
  let total = 0
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json') || f === 'index.json') continue
    const data = JSON.parse(readFileSync(resolve(dir, f), 'utf8'))
    // each rating file is a list of puzzles
    if (Array.isArray(data)) total += data.length
    else if (data && Array.isArray((data as { puzzles?: unknown[] }).puzzles)) total += (data as { puzzles: unknown[] }).puzzles.length
  }
  return total
}

/** Count the opening names (keys of public/data/openings.json). */
function countOpeningNames(): number {
  const data = JSON.parse(readFileSync(resolve('public/data/openings.json'), 'utf8'))
  return Object.keys(data as Record<string, unknown>).length
}

describe('content inventory (R-PAR-2: counts only rise)', () => {
  it('has at least the verified counts', () => {
    // opening packs in public/opening-packs
    expect(readdirSync(resolve('public/opening-packs')).filter((f) => f.endsWith('.json')).length).toBeGreaterThanOrEqual(55)
    // puzzles
    expect(countPuzzles()).toBeGreaterThanOrEqual(104000)
    // opening names
    expect(countOpeningNames()).toBeGreaterThanOrEqual(3865)
    // variants
    expect(VARIANTS.length).toBeGreaterThanOrEqual(18)
    // bots
    expect(BOTS.length).toBeGreaterThanOrEqual(15)
    // challenge kinds
    expect(Object.keys(CHALLENGES).length).toBeGreaterThanOrEqual(19)
    // draw brushes
    expect(Object.keys(BRUSHES).length).toBeGreaterThanOrEqual(9)
  })

  it('has all ten i18n languages', () => {
    const dir = resolve('src/i18n')
    const langs = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json')
    expect(langs.length).toBeGreaterThanOrEqual(10)
  })
})
