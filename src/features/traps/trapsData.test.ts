import { describe, expect, it } from 'vitest'
import { buildTrapLesson } from './trapCourse'
import { filterTrapGroups, groupTraps, trapMoves, type Trap } from './trapsData'

const trap: Trap = {
  id: 't1',
  name: 'Test Trap',
  eco: 'C20',
  opening: 'Test Opening',
  openingSlug: 'test-opening',
  level: '1200',
  side: 'w',
  result: 'material',
  materialDelta: '+1',
  pgn: '1. e4 e5 2. Bc4 Nc6 3. Qh5',
  criticalPly: 3,
  criticalMove: '3...Nc6',
  criticalAnnotation: '??',
  refutationMove: '3...g6',
  why: 'Because.',
  refutation: 'Block it.',
  patterns: ['mate'],
  popularity: 10,
}

describe('trapsData', () => {
  it('groups and filters traps', () => {
    const groups = groupTraps([trap, { ...trap, id: 't2', name: 'Other', opening: 'Other', openingSlug: 'other', eco: 'B00' }])
    expect(groups.length).toBe(2)
    expect(filterTrapGroups(groups, 'test')[0].traps[0].id).toBe('t1')
  })

  it('extracts moves and builds a lesson', () => {
    expect(trapMoves(trap)).toEqual(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5'])
    const lesson = buildTrapLesson(trap)
    expect(lesson.moves).toHaveLength(5)
    expect(lesson.refutation.at(-1)).toBe('g6')
  })
})
