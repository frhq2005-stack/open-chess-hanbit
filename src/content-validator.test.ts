import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { collectReport, validateFile } from '../scripts/content-validator.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'cv-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

describe('content validator', () => {
  it('validates the real content: all legal', () => {
    const report = collectReport()
    expect(report.flagged).toBe(0)
    const byName: Record<string, { total: number; legal: number; flagged: number }> = {}
    for (const s of report.sets) byName[s.name] = s
    expect(byName['puzzles'].total).toBe(104000)
    expect(byName['opening-catalog entries'].total).toBe(55)
    expect(byName['opening packs'].total).toBe(55)
    expect(byName['openings.json (positions)'].total).toBe(3865)
  })

  it('flags a bad opening-catalog fixture', () => {
    const f = join(tmp, 'opening-catalog.json')
    writeFileSync(f, JSON.stringify([{ id: 'x' }]))
    const r = validateFile(f)
    expect(r.ok).toBe(false)
    expect(r.flagged).toBe(1)
    expect(r.total).toBe(1)
    expect(r.errors.join(' ')).toContain('name')
    expect(r.errors.join(' ')).toContain('file')
  })

  it('flags invalid JSON', () => {
    const f = join(tmp, 'openings.json')
    writeFileSync(f, '{oops')
    const r = validateFile(f)
    expect(r.ok).toBe(false)
    expect(r.errors.join(' ')).toContain('invalid JSON')
  })

  it('flags a bad puzzle item', () => {
    const dir = join(tmp, 'puzzles')
    mkdirSync(dir)
    const f = join(dir, 'r1000.json')
    writeFileSync(f, JSON.stringify([['only-one-field']]))
    const r = validateFile(f)
    expect(r.ok).toBe(false)
    expect(r.flagged).toBe(1)
    expect(r.errors.join(' ')).toContain('expected at least 5')
  })
})
