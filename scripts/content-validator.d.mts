export interface FileReport {
  ok: boolean
  total: number
  legal: number
  flagged: number
  errors: string[]
}

export interface SetReport {
  name: string
  total: number
  legal: number
  flagged: number
}

export interface CollectReport {
  sets: SetReport[]
  total: number
  legal: number
  flagged: number
}

export function validateFile(path: string): FileReport
export function collectReport(): CollectReport
