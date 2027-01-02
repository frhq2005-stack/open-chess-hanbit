/**
 * Unified endgame curriculum (V3 canonical, merged with V2/V1 where available).
 * Rich fields (shapes/feedback/replySay/keyIdeas/commonMistakes) are preserved.
 */
import unified from './endgames.unified.json'

export interface EndgameText { en: string; es: string }
export type EndgameGoal = 'mate' | 'win' | 'draw' | 'promote' | 'pawn'

export interface EndgameShapeArrow { orig: string; dest: string; brush?: string }
export type EndgameShapes = {
  highlights?: Record<string, string>
  arrows?: EndgameShapeArrow[]
}

export type EndgameStep =
  | {
      kind: 'puzzle'
      fen: string
      text: EndgameText
      moves: string[]
      also?: string[]
      highlights?: Record<string, string>
      arrows?: EndgameShapeArrow[]
      feedback?: Record<string, EndgameText>
      replySay?: EndgameText
      explain?: EndgameText
    }
  | { kind: 'practice'; fen: string; text: EndgameText; goal: EndgameGoal; hold?: number }

export interface EndgameLevel {
  id: string
  n: number
  name: EndgameText
  steps: EndgameStep[]
}

export interface EndgameLesson {
  id: string
  goal: EndgameGoal
  side: 'w' | 'b'
  title: EndgameText
  intro: EndgameText
  summary?: EndgameText
  keyIdeas?: { en: string[]; es: string[] }
  commonMistakes?: { en: string[]; es: string[] }
  category?: EndgameCategory
  difficulty?: number
  prerequisites?: string[]
  sourceProvenance?: unknown
  lesson: EndgameStep[]
  levels: EndgameLevel[]
  pattern?: boolean
  table?: string
}

export type EndgameCategory = 'fundamental-checkmates'|'pawn-endgames'|'rook-endgames'|'queen-endgames'|'minor-piece-endgames'|'mixed-material-endgames'|'defensive-techniques'

export const ENDGAME_CATEGORY_ORDER: EndgameCategory[] = [
  'fundamental-checkmates','pawn-endgames','rook-endgames','queen-endgames','minor-piece-endgames','defensive-techniques','mixed-material-endgames'
]

export const ENDGAMES: EndgameLesson[] = (unified as any).lessons as EndgameLesson[]

export const ENDGAME_CATEGORY: Record<string, EndgameCategory> = Object.fromEntries(
  ENDGAMES.map((l) => [l.id, (l.category ?? 'mixed-material-endgames') as EndgameCategory]),
) as Record<string, EndgameCategory>
