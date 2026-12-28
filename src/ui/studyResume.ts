const RESUME_KEY = 'hanbit:study-resume'
const RESUMABLE = /^(lessons\/[^/]+|openings\/(?:lesson|trainer|drills)\/[^/]+(?:\/[^/]+)?|traps\/[^/]+|endgames\/[^/]+|middlegame\/[^/]+|puzzles\/(?:rated|daily|rush\/[^/]+|mistakes|review)|review\/[^/]+)$/

export function rememberStudyPath(path: string, search = '') {
  const normalized = path.replace(/^\/+/, '')
  if (!RESUMABLE.test(normalized)) return
  window.localStorage.setItem(RESUME_KEY, `/${normalized}${search}`)
}

export function studyResumePath(): string | null {
  const path = window.localStorage.getItem(RESUME_KEY)
  return path && RESUMABLE.test(path.replace(/^\/+/, '').split('?')[0]) ? path : null
}
