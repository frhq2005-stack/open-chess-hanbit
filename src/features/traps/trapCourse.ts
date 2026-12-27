import { trapMoves, type Trap } from './trapsData'

export interface TrapPack {
  entry: {
    id: string
    name: string
    family: string
    eco: string
    color: Trap['side']
  }
  moves: string[]
  refutation: string[]
  trap: Trap
}

export function buildTrapLesson(trap: Trap): TrapPack {
  const moves = trapMoves(trap)
  const ref = trap.refutationMove.replace(/^\d+\.+\s*/, '').trim()
  const refutation = ref ? [...(trap.criticalPly > 0 ? moves.slice(0, trap.criticalPly - 1) : moves.slice(0, -1)), ref] : []
  return {
    entry: { id: `trap-${trap.id}`, name: trap.name, family: trap.opening, eco: trap.eco, color: trap.side },
    moves,
    refutation,
    trap,
  }
}
