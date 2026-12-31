export type CourseColor = 'w' | 'b'

export interface CourseIndex {
  format: 'hanbit-curriculum'
  version: 2
  slug: string
  name: string
  color: CourseColor
  presentation?: { defaultView?: string; tabs?: string[]; profileSelection?: string; reviewIdentity?: string }
  profiles: Record<string, { rating: number; modules: string[]; lessonCount: number; sourceDates?: (string | null)[]; conflictCount: number }>
  counts: { positions: number; paths: number; lessons: number; explanations: number }
}

export interface CourseChapter {
  title: string
  level: 'chapter' | 'subchapter' | 'section'
  parentId: string | null
  order: number
  lessonIds: string[]
  children: string[]
  metadata?: { title?: string; level?: string }
}

export interface CourseProfile {
  rating: number
  chapters: Record<string, CourseChapter>
  modules: string[]
  lessonIds: string[]
  recommendations: Record<string, string[]>
  conflicts: Record<string, string[]>
  sourceDates?: (string | null)[]
}

export interface CoursePathStep {
  uci: string
  san: string
  positionId: string
  reviewId?: string
}

export interface CourseDrill {
  reviewId: string
  positionId: string
  expectedUci: string
  ply: number
  explanationId: string
}

export interface CourseLesson {
  lineId: string
  chapterId: string
  rating: number
  title: string
  incomplete: boolean
  drills: CourseDrill[]
  modes: ('guided' | 'recall' | 'review')[]
  sourceNotes: string[]
}

export interface CourseExplanation {
  status: 'needs_authoring' | 'verified'
  intention: string | null
  opponentThreat: string | null
  plan: string | null
  alternatives: Array<{ uci: string; reason: string }>
  annotations: Array<{ ply: number; text: string }>
  evidence: string[]
}

export interface CourseMatchup { name: string; score: number }
export interface CourseManifestEntry { slug: string; name: string; color: CourseColor; profiles: number[]; tags?: string[]; goodAgainst?: CourseMatchup[]; badAgainst?: CourseMatchup[] }
export interface CourseCatalogManifest { format: string; version: number; courses: CourseManifestEntry[] }

const REMOTE_BASE = 'https://huggingface.co/datasets/Haaaaaanzi/hanbit-curriculum-data/resolve/main'
const cache = new Map<string, Promise<unknown>>()


function resolveLocalUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  const base = import.meta.env.BASE_URL || '/'
  const root = base === './' ? window.location.origin + '/' : new URL(base, window.location.origin).toString()
  return new URL(url.replace(/^\.\//, ''), root).toString()
}
async function fetchJsonRaw<T>(url: string): Promise<T> {
  // On native Capacitor, use CapacitorHttp for cross-origin requests to avoid CORS (e.g. HF).
  const isRemote = /^https?:\/\//i.test(url) && !url.includes('localhost')
  const cap = (globalThis as any).Capacitor
  if (isRemote && cap?.isNativePlatform?.() && cap?.Plugins?.CapacitorHttp?.get) {
    const res = await cap.Plugins.CapacitorHttp.get({ url, headers: { Accept: 'application/json' } })
    if (res.status < 200 || res.status >= 300) throw new Error(`${res.status} ${url}`)
    return (typeof res.data === 'string' ? JSON.parse(res.data) : res.data) as T
  }
  const res = await fetch(resolveLocalUrl(url))
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json() as Promise<T>
}

async function fetchJson<T>(url: string): Promise<T> {
  const existing = cache.get(url)
  if (existing) return existing as Promise<T>
  const p = fetchJsonRaw<T>(url).catch((err) => { cache.delete(url); throw err })
  cache.set(url, p)
  return p
}

function localBase(slug: string) { return `${import.meta.env.BASE_URL}data/courses/${encodeURIComponent(slug)}` }
function remoteBase(slug: string) { return `${REMOTE_BASE}/courses/${encodeURIComponent(slug)}` }

async function fetchCourseJson<T>(slug: string, file: string): Promise<T> {
  const local = `${localBase(slug)}/${file}`
  // Prefer local bundled copy (offline/bundled). Fall back to remote.
  try {
    const res = await fetch(resolveLocalUrl(local))
    if (res.ok) return await res.json() as T
  } catch {
    // ignore and try remote
  }
  return fetchJson<T>(`${remoteBase(slug)}/${file}`)
}

export async function loadCourseManifest(): Promise<CourseManifestEntry[]> {
  try {
    const m = await fetchJson<CourseCatalogManifest>(`${import.meta.env.BASE_URL}data/courses/manifest.json`)
    if (m && Array.isArray(m.courses)) return m.courses
  } catch {
    // fallback
  }
  return listBuiltInCourses()
}

export async function loadCourseIndex(slug: string): Promise<CourseIndex> {
  return fetchCourseJson<CourseIndex>(slug, 'index.json')
}
export async function loadCourseProfile(slug: string, rating: number): Promise<CourseProfile> {
  return fetchCourseJson<CourseProfile>(slug, `profile-${rating}.json`)
}
export async function loadCourseLessons(slug: string): Promise<Record<string, CourseLesson>> {
  return fetchCourseJson<Record<string, CourseLesson>>(slug, 'lessons.json')
}
export async function loadCoursePaths(slug: string): Promise<Record<string, CoursePathStep[]>> {
  return fetchCourseJson<Record<string, CoursePathStep[]>>(slug, 'paths.json')
}
export async function loadCoursePositions(slug: string): Promise<Record<string, string>> {
  return fetchCourseJson<Record<string, string>>(slug, 'positions.json')
}
export async function loadCourseExplanations(slug: string): Promise<Record<string, CourseExplanation>> {
  return fetchCourseJson<Record<string, CourseExplanation>>(slug, 'explanations.json')
}

export function listBuiltInCourses(): CourseManifestEntry[] {
  return [
    { slug: 'catalan-opening', name: 'Catalan Opening', color: 'w', profiles: [1400, 1600, 1800, 2000, 2200] },
  ]
}

export function courseStorageKey(slug: string) { return `hanbit-course:${slug}:profile` }
export function loadSelectedProfile(slug: string, available: number[]): number {
  const raw = localStorage.getItem(courseStorageKey(slug))
  const n = raw ? Number(raw) : NaN
  if (available.includes(n)) return n
  return available.includes(1400) ? 1400 : available[0] ?? 1400
}
export function saveSelectedProfile(slug: string, rating: number) {
  localStorage.setItem(courseStorageKey(slug), String(rating))
}

export function profileDueKey(slug: string, reviewId: string) { return `course:${slug}:${reviewId}` }
