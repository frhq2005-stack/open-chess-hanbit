import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { ENDGAMES } from './endgamesData'

describe('endgame catalogue', () => {
  it('has one entry per id and every level numbered in order', () => {
    const ids = ENDGAMES.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const lesson of ENDGAMES) {
      expect(lesson.lesson.length, lesson.id).toBeGreaterThan(0)
      expect(lesson.levels.map((l) => l.n), lesson.id).toEqual(lesson.levels.map((_, i) => i + 1))
    }
  })

  it('starts every step from a legal position and keeps its expected moves legal', () => {
    for (const lesson of ENDGAMES) {
      for (const step of [...lesson.lesson, ...lesson.levels.flatMap((l) => l.steps)]) {
        const chess = new Chess(step.fen)
        if (step.kind !== 'puzzle') {
          expect(step.goal, `${lesson.id}: a practice step needs a goal`).toBeTruthy()
          continue
        }
        expect(step.moves.length, `${lesson.id}: a puzzle step needs a line`).toBeGreaterThan(0)
        for (const [i, uci] of step.moves.entries()) {
          const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
          expect(move, `${lesson.id}: ${uci}`).toBeTruthy()
          // the alternatives stand in for the last move only
          if (i === step.moves.length - 2 && step.also) {
            const last = step.moves[step.moves.length - 1]
            for (const alt of step.also) {
              expect(chess.move({ from: alt.slice(0, 2), to: alt.slice(2, 4), promotion: alt[4] }), `${lesson.id}: ${alt}`).toBeTruthy()
              chess.undo()
            }
            void last
          }
        }
      }
    }
  })

  it('teaches queen-versus-king mate without exposing the queen and ends with checkmate', () => {
    const lesson = ENDGAMES.find((item) => item.id === 'queen-checkmate')
    expect(lesson).toBeDefined()
    const steps = lesson!.lesson
    const squeeze = steps[0]
    expect(squeeze.kind).toBe('puzzle')
    if (squeeze.kind !== 'puzzle') return

    const chess = new Chess(squeeze.fen)
    for (const [index, uci] of squeeze.moves.entries()) {
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      expect(move, uci).toBeTruthy()
      if (chess.turn() === 'b' && !chess.isGameOver()) {
        expect(
          chess.moves({ verbose: true }).some((reply) => reply.captured === 'q'),
          `black must not be able to capture the queen after ply ${index + 1}`,
        ).toBe(false)
      }
    }

    const finish = steps.at(-1)
    expect(finish?.kind).toBe('puzzle')
    if (finish?.kind !== 'puzzle') return
    const mate = new Chess(finish.fen)
    for (const uci of finish.moves) {
      expect(mate.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }), uci).toBeTruthy()
    }
    expect(mate.isCheckmate()).toBe(true)
  })
})
