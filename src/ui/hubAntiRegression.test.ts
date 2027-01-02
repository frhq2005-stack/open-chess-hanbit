import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const files = [
  'src/features/home/Home.tsx',
  'src/features/lessons/Lessons.tsx',
  'src/features/openings/Openings.tsx',
  'src/features/traps/TrapsPanel.tsx',
]

describe('hub board anti-regression', () => {
  it('keeps catalogue and progress hubs free of mounted boards and move arrows', () => {
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      expect(source, `${file} mounts <Board>`).not.toMatch(/<Board(?:\s|>)/)
      expect(source, `${file} renders legacy move arrows`).not.toContain('<<')
      expect(source, `${file} renders legacy move arrows`).not.toContain('>>')
    }
  })
})
