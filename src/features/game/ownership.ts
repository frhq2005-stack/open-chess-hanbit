import type { GameRow, GameOwnership } from '../../db/db'

/**
 * Apply one relabel to a game row (pure). R-GM-2: the labels change; the row keeps its other
 * fields. Relabel or side change deletes the game's derived evidence and rebuilds it; that
 * rebuild is not implemented yet (no competency evidence code exists yet).
 */
export function relabel(row: GameRow, ownership: GameOwnership, mySide?: 'w' | 'b'): GameRow {
  return { ...row, ownership, mySide }
}

/**
 * R-GM-1: only a game with ownership 'mine', a known side and unassisted plies creates
 * competency evidence, stats and cards.
 */
export function createsEvidence(row: GameRow): boolean {
  return row.ownership === 'mine' && (row.mySide === 'w' || row.mySide === 'b') && !row.assisted
}
