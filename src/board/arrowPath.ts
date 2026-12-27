export interface ArrowPoint { x: number; y: number }

/**
 * The L-shaped path for a knight-like move (1,2) or (2,1) in board-square units.
 * Returns null for straight/non-knight moves. The long leg goes first (horizontal when dx > dy),
 * keeping the end margin chessground applies so the arrowhead lands at the same place.
 */
export function knightArrowPath(x1: number, y1: number, x2: number, y2: number): string | null {
  const tx = Math.round(x2 - x1)
  const ty = Math.round(y2 - y1)
  const ax = Math.abs(tx)
  const ay = Math.abs(ty)
  if (!((ax === 1 && ay === 2) || (ax === 2 && ay === 1))) return null
  // chessground stops the line short of the target centre by this margin
  const margin = Math.hypot(x1 + tx - x2, y1 + ty - y2)
  const horizontalFirst = ax > ay
  const cx = horizontalFirst ? x1 + tx : x1
  const cy = horizontalFirst ? y1 : y1 + ty
  const ex = horizontalFirst ? x1 + tx : x1 + tx - Math.sign(tx) * margin
  const ey = horizontalFirst ? y1 + ty - Math.sign(ty) * margin : y1 + ty
  return `M${x1},${y1} L${cx},${cy} L${ex},${ey}`
}
