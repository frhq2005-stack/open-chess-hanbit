import { describe, expect, it } from 'vitest'
import type { GameRow } from '../../db/db'
import { createsEvidence, relabel } from './ownership'

const base = {
  id: 'g1',
  updatedAt: 1,
  source: 'bot',
  pgn: '1. e4 *',
  white: 'Me',
  black: 'Pip',
  result: '*',
  date: 1,
  ownership: 'mine',
  mySide: 'w',
  assisted: false,
  assistedPlies: [],
} as GameRow

describe('relabel', () => {
  it('sets the new labels', () => {
    const r = relabel(base, 'study', undefined)
    expect(r.ownership).toBe('study')
    expect(r.mySide).toBeUndefined()
  })
  it('keeps the other fields', () => {
    const r = relabel(base, 'other', 'b')
    expect(r.id).toBe('g1')
    expect(r.black).toBe('Pip')
    expect(r.ownership).toBe('other')
    expect(r.mySide).toBe('b')
  })
})

describe('createsEvidence', () => {
  it('is true only for mine, known side and unassisted plies', () => {
    expect(createsEvidence(base)).toBe(true)
    expect(createsEvidence(relabel(base, 'study'))).toBe(false)
    expect(createsEvidence({ ...base, ownership: 'mine', mySide: undefined })).toBe(false)
    expect(createsEvidence({ ...base, ownership: 'mine', mySide: 'w', assisted: true })).toBe(false)
  })
})
