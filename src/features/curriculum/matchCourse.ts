import type { CourseManifestEntry } from './courseV2'

function norm(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() }

export function matchCourseSlug(openingName: string | undefined, courses: CourseManifestEntry[]): CourseManifestEntry | null {
  if (!openingName) return null
  const n = norm(openingName)
  if (!n) return null
  // exact/contains slug-name match
  let best: { c: CourseManifestEntry; score: number } | null = null
  for (const c of courses) {
    const cn = norm(c.name)
    if (!cn) continue
    if (n === cn || n.includes(cn) || cn.includes(n)) {
      const score = Math.min(n.length, cn.length) + (n.startsWith(cn) || cn.startsWith(n) ? 5 : 0)
      if (!best || score > best.score) best = { c, score }
      continue
    }
    const nt = new Set(n.split(' ').filter((t) => t.length > 2))
    const ct = cn.split(' ').filter((t) => t.length > 2)
    const overlap = ct.filter((t) => nt.has(t)).length
    const score = overlap >= Math.min(2, ct.length) && overlap > 0 ? overlap * 2 : 0
    if (score > 0 && (!best || score > best.score)) best = { c, score }
  }
  return best && best.score >= 2 ? best.c : null
}
