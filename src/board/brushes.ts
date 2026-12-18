import type { DrawBrushes } from '@lichess-org/chessground/draw'

/**
 * Hanbit's high-visibility arrow brushes: the suggestion is neon green and the threat neon pink,
 * so both stay readable on every board theme. The 0.15.1 app drew them in these colours.
 */
export const BRUSHES: DrawBrushes = {
  green: { key: 'g', color: '#39FF88', opacity: 0.9, lineWidth: 10 },
  paleGreen: { key: 'pg', color: '#7DFFB2', opacity: 0.7, lineWidth: 8 },
  red: { key: 'r', color: '#FF4FD8', opacity: 0.9, lineWidth: 10 },
  paleRed: { key: 'pr', color: '#FF8AE8', opacity: 0.72, lineWidth: 8 },
  blue: { key: 'b', color: '#3B82F6', opacity: 0.85, lineWidth: 10 },
  paleBlue: { key: 'pb', color: '#60A5FA', opacity: 0.75, lineWidth: 10 },
  yellow: { key: 'y', color: '#EAB308', opacity: 0.85, lineWidth: 10 },
  paleGrey: { key: 'pgr', color: '#9CA3AF', opacity: 0.6, lineWidth: 8 },
  purple: { key: 'p', color: '#A78BFA', opacity: 0.85, lineWidth: 10 },
}
