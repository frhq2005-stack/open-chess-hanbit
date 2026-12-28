import { Chess, type Move } from 'chess.js'

export type CoachMode = 'simple' | 'notation'
export type CoachMood = 'neutral' | 'thinking' | 'celebrate' | 'alert'

const BANNED_FILLER = [
  'the opponent is playing a move',
  'good move',
  'white to move',
  'black to move',
]

const BANNED_PATTERNS = [
  /\bthe opponent is playing a move\b/i,
  /\bgood move\b/i,
  /\bwhite to move\b/i,
  /\bblack to move\b/i,
]

export function isBannedCoachText(text: string): boolean {
  const t = text.trim().toLowerCase()
  if (!t) return true
  return BANNED_PATTERNS.some((p) => p.test(t))
}

export function hasRawNotation(text: string): boolean {
  // raw coordinates like e4, a1-h8, O-O, or SAN-like Nf3/Qb6+ in simple mode
  return /\b[O0]-[O0](?:-[O0])?\b/.test(text) || /\b[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?\b/.test(text)
}

export function assertSimpleCoachText(text: string): void {
  if (isBannedCoachText(text)) throw new Error(`Banned filler coach text: ${text}`)
  if (hasRawNotation(text)) throw new Error(`Raw notation in Simple Words mode: ${text}`)
}

export interface CoachExplanation {
  text: string
  mood: CoachMood
}

function pieceWord(type: string): string {
  switch (type) {
    case 'p': return 'pawn'
    case 'n': return 'knight'
    case 'b': return 'bishop'
    case 'r': return 'rook'
    case 'q': return 'queen'
    case 'k': return 'king'
    default: return 'piece'
  }
}

function centerNote(move: Move): string | null {
  const center = new Set(['d4','e4','d5','e5'])
  if (center.has(move.to)) return 'toward the center'
  return null
}

export function explainMoveSimple(fen: string, moveSanOrUci: string): CoachExplanation {
  const g = new Chess(fen)
  let move: Move | null = null
  try {
    // try SAN first
    move = g.move(moveSanOrUci)
  } catch {
    try {
      move = g.move({ from: moveSanOrUci.slice(0,2), to: moveSanOrUci.slice(2,4), promotion: moveSanOrUci[4] as any })
    } catch { move = null }
  }
  if (!move) {
    return { text: 'Look for a safe move that protects your pieces and fights for the center.', mood: 'neutral' }
  }

  if (g.isCheckmate()) {
    return { text: 'That move gives checkmate. The king is attacked and has no safe escape square.', mood: 'celebrate' }
  }

  const parts: string[] = []
  const who = pieceWord(move.piece)
  if (move.captured) {
    parts.push(`Take the ${pieceWord(move.captured)} with your ${who} to win material.`)
  } else if (move.san.includes('+')) {
    parts.push(`Give check with your ${who} and force the king to respond.`)
  } else if (move.san === 'O-O' || move.san === 'O-O-O') {
    parts.push('Castle to tuck your king to safety and bring your rook into the game.')
  } else if (move.piece === 'p' && (move.to[1] === '8' || move.to[1] === '1')) {
    parts.push('Push your pawn to the end and promote it for a stronger piece.')
  } else {
    const center = centerNote(move)
    const ideas: string[] = []
    if (center) ideas.push(center)
    if (move.piece === 'n' || move.piece === 'b') ideas.push('develop a piece')
    if (move.piece === 'k') ideas.push('keep your king safe')
    if (ideas.length > 0) {
      parts.push(`Move your ${who} ${ideas[0]} to improve your position.`)
    } else {
      parts.push(`Move your ${who} to a safer, more active square.`)
    }
  }

  // tactical/defensive hints
  if (g.inCheck()) parts.push('Your king safety matters next—look for checks and escape squares.')
  const text = parts.join(' ').replace(/\s+/g, ' ').trim()
  return { text, mood: move.captured ? 'celebrate' : 'neutral' }
}

export function explainPlanSimple(context: { phase?: 'opening' | 'middlegame' | 'endgame'; danger?: 'none' | 'hanging' | 'trap' | 'mate' }): CoachExplanation {
  if (context.danger === 'mate') return { text: 'Watch out for checkmate. Protect your king and block the attack.', mood: 'alert' }
  if (context.danger === 'trap') return { text: 'Careful—this looks like a trap. Check the safe square before you move.', mood: 'alert' }
  if (context.danger === 'hanging') return { text: 'A piece may be left unprotected. Protect it or move it to a safe square.', mood: 'alert' }
  if (context.phase === 'opening') return { text: 'Fight for the center, develop your pieces, and keep your king safe.', mood: 'neutral' }
  if (context.phase === 'endgame') return { text: 'Activate your king, protect your pawns, and look for a safe promotion plan.', mood: 'neutral' }
  return { text: 'Look for checks, captures, and threats. Keep your pieces protected.', mood: 'neutral' }
}

export function formatCoachText(text: string, mode: CoachMode): string {
  if (mode === 'notation') return text
  // simple mode: strip common SAN tokens/coords
  return text
    .replace(/\b[O0]-[O0]-[O0]\b/g, 'castle queenside')
    .replace(/\b[O0]-[O0]\b/g, 'castle')
    .replace(/\b[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?\b/g, 'that move')
    .replace(/\s+/g, ' ')
    .trim()
}

export const COACH_BANNED_FILLER = BANNED_FILLER
