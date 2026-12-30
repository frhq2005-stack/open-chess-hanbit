import { Chess } from 'chess.js'

export interface ExploreOpening { i: number; slug: string; name: string; color: 'w'|'b'; profiles: number[]; lineCount: number; chapterCount: number }
export interface ExploreOpeningsFile { format: string; version: number; openings: ExploreOpening[] }
export interface ExploreManifest { format: string; version: number; hash: 'fnv1a64'; bucketBits: number; openings: number; positionKeys: number; entries: number; buckets: Record<string,{file:string;positions:number;bytes:number;sha256:string}>; openingsFile:{file:string;bytes:number;sha256:string} }
export interface ExploreLineMeta { id: string; lessonId: string; ch?: string; t: string; san: string; uci: string; n: number; rMask: number }
export interface ExploreChapterMeta { id: string; title: string; level: string; parentId: string|null; order: number }
export interface ExploreOpeningMeta { slug: string; name: string; color: 'w'|'b'; profiles: number[]; chapters: ExploreChapterMeta[]; lines: ExploreLineMeta[] }

export type Hit = [number, number, number, number, string, string] // [openingIdx, rMask, lineIdx, ply, contUci, contSan]

const REMOTE_BASE = 'https://huggingface.co/datasets/Haaaaaanzi/hanbit-curriculum-data/resolve/main/explore'
const LOCAL_BASE = `${import.meta.env.BASE_URL}data/explore`
const cache = new Map<string, Promise<any>>()

function fnv1a64(str: string): bigint {
  let h = 0xcbf29ce484222325n
  const bytes = new TextEncoder().encode(str)
  for (let i = 0; i < bytes.length; i++) {
    h ^= BigInt(bytes[i])
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn
  }
  return h
}

export function normEpd(fen: string): string {
  const b = new Chess(fen)
  return b.fen().split(' ').slice(0, 4).join(' ')
}

export function epdKey(fenOrEpd: string): string {
  const epd = fenOrEpd.split(' ').length >= 4 ? normEpd(fenOrEpd) : fenOrEpd
  return fnv1a64(epd).toString(16).padStart(16, '0')
}

export function bucketFor(fenOrEpd: string, bits = 8): string {
  const epd = fenOrEpd.split(' ').length >= 4 ? normEpd(fenOrEpd) : fenOrEpd
  const mask = (1n << BigInt(bits)) - 1n
  const v = fnv1a64(epd) & mask
  return v.toString(16).padStart(2, '0')
}


function resolveLocalUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  const base = import.meta.env.BASE_URL || '/'
  const root = base === './' ? window.location.origin + '/' : new URL(base, window.location.origin).toString()
  return new URL(url.replace(/^\.\//, ''), root).toString()
}
async function fetchJsonRaw<T>(url: string): Promise<T> {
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

async function fetchJson<T>(local: string, remote: string): Promise<T> {
  const k = local + '|' + remote
  const ex = cache.get(k); if (ex) return ex as Promise<T>
  const p = (async () => {
    try { return await fetchJsonRaw<T>(local) } catch {}
    return await fetchJsonRaw<T>(remote)
  })().catch((e) => { cache.delete(k); throw e })
  cache.set(k, p)
  return p
}

export async function loadExploreManifest(): Promise<ExploreManifest> {
  return fetchJson<ExploreManifest>(`${LOCAL_BASE}/manifest.json`, `${REMOTE_BASE}/manifest.json`)
}
export async function loadExploreOpenings(): Promise<ExploreOpeningsFile> {
  return fetchJson<ExploreOpeningsFile>(`${LOCAL_BASE}/openings.json`, `${REMOTE_BASE}/openings.json`)
}
export async function loadOpeningMeta(slug: string): Promise<ExploreOpeningMeta> {
  return fetchJson<ExploreOpeningMeta>(`${LOCAL_BASE}/openings/${encodeURIComponent(slug)}.json`, `${REMOTE_BASE}/openings/${encodeURIComponent(slug)}.json`)
}
export async function loadPositionBucket(file: string): Promise<Record<string, Hit[]>> {
  return fetchJson<Record<string, Hit[]>>(`${LOCAL_BASE}/${file}`, `${REMOTE_BASE}/${file}`)
}

export function ratingsFromMask(mask: number): number[] {
  const RATINGS = [800,1000,1200,1400,1600,1800,2000,2200]
  const out: number[] = []
  for (let i=0;i<RATINGS.length;i++) if (mask & (1<<i)) out.push(RATINGS[i])
  return out
}

export interface PositionHit {
  opening: ExploreOpening
  line: ExploreLineMeta
  chapter?: ExploreChapterMeta
  ply: number
  contUci: string
  contSan: string
  ratings: number[]
}

export async function queryPosition(fen: string): Promise<{ openings: ExploreOpening[]; hits: PositionHit[]; epd: string } | null> {
  try {
    const [manifest, openingsFile] = await Promise.all([loadExploreManifest(), loadExploreOpenings()])
    const epd = normEpd(fen)
    const bucket = bucketFor(epd, manifest.bucketBits)
    const bucketMeta = manifest.buckets[bucket]
    if (!bucketMeta) return { openings: openingsFile.openings, hits: [], epd }
    const data = await loadPositionBucket(bucketMeta.file)
    const key = epdKey(epd)
    const raw = data[key] || []
    const neededSlugs = [...new Set(raw.map(h => openingsFile.openings[h[0]]?.slug).filter(Boolean))] as string[]
    const metas = await Promise.all(neededSlugs.map(async (s) => [s, await loadOpeningMeta(s)] as const))
    const metaBySlug = new Map(metas)
    const hits: PositionHit[] = raw.map(h => {
      const opening = openingsFile.openings[h[0]]
      const meta = metaBySlug.get(opening?.slug)
      const line = meta?.lines?.[h[2]]
      const chapter = line?.ch ? meta?.chapters?.find(c => c.id === line.ch) : undefined
      return opening && line ? { opening, line, chapter, ply: h[3], contUci: h[4], contSan: h[5], ratings: ratingsFromMask(h[1]) } : null
    }).filter(Boolean) as PositionHit[]
    return { openings: openingsFile.openings, hits, epd }
  } catch {
    return null
  }
}

export function groupHitsByOpening(hits: PositionHit[]) {
  const map = new Map<string, { opening: ExploreOpening; lines: Map<string, { line: ExploreLineMeta; chapter?: ExploreChapterMeta; ratings: Set<number>; continuations: Map<string, {uci:string;san:string;count:number;ratings:Set<number>}> }> }>()
  for (const h of hits) {
    let g = map.get(h.opening.slug)
    if (!g) { g = { opening: h.opening, lines: new Map() }; map.set(h.opening.slug, g) }
    let l = g.lines.get(h.line.id)
    if (!l) { l = { line: h.line, chapter: h.chapter, ratings: new Set(), continuations: new Map() }; g.lines.set(h.line.id, l) }
    h.ratings.forEach(r => l!.ratings.add(r))
    if (h.contUci) {
      const c = l.continuations.get(h.contUci)
      if (c) { c.count++; h.ratings.forEach(r => c.ratings.add(r)) }
      else l.continuations.set(h.contUci, { uci: h.contUci, san: h.contSan, count: 1, ratings: new Set(h.ratings) })
    }
  }
  return [...map.values()].map(g => ({
    opening: g.opening,
    lines: [...g.lines.values()].map(l => ({ line: l.line, chapter: l.chapter, ratings: [...l.ratings].sort((a,b)=>a-b), continuations: [...l.continuations.values()].sort((a,b)=>b.count-a.count) })),
  }))
}

export interface SavedPosition { id: string; name: string; fen: string; createdAt: number }
const SAVED_KEY = 'hanbit-explore-saved'
export function loadSavedPositions(): SavedPosition[] {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]') } catch { return [] }
}
export function saveSavedPositions(items: SavedPosition[]) { localStorage.setItem(SAVED_KEY, JSON.stringify(items.slice(0,200))) }
