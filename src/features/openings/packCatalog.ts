import type { Lang } from '../../settings'

export type PackColor = 'w' | 'b'
export type LocalizedText = { en: string } & Partial<Record<Lang, string>>

export interface PackStats {
  chapters: number
  positions: number
  branches: number
  lines: number
  moves: number
  trainable: number
  transpositions: number
  opponentPositions: number
  opponentLegal: number
  opponentCovered: number
  responseCoverage: number
  practicalCoverage: number
  traps: number
}

export type OpeningStyle = 'solid' | 'balanced' | 'positional' | 'sharp' | 'aggressive'

export interface PackEntry {
  id: string
  name: string
  family: string
  eco: string
  color: PackColor
  version: number
  rating?: number
  size: number
  sha256: string
  file: string
  updated: string
  summary: LocalizedText
  stats: PackStats
  style?: OpeningStyle
  riskScore?: number
  beginnerFit?: boolean
  side?: 'white' | 'black'
}

export interface MoveCount {
  san: string
  games: number
  share: number
  white: number
  draws: number
  black: number
}

export interface TreeNode {
  san: string
  comment?: LocalizedText
  children?: TreeNode[]
}

export interface Chapter {
  id: string
  title: string
  tree: TreeNode[]
  plan?: LocalizedText
}

export interface PackTrap {
  id: string
  move: string
  line: string[]
  punish: string[]
  games: number
  share: number
  score: number
  bestScore: number
  opening?: string
}

export interface PackGuide {
  goal: LocalizedText
  strengths: LocalizedText[]
  weaknesses: LocalizedText[]
}

export interface OpeningPack {
  format: string
  id: string
  version: number
  name: string
  eco: string
  color: PackColor
  summary: LocalizedText
  ideas: LocalizedText[]
  guide?: PackGuide
  source?: string
  updated: string
  chapters: Chapter[]
  ratingIndex: Record<string, Record<string, MoveCount[]>>
  traps: PackTrap[]
}

export interface PackLine {
  id: string
  chapterId: string
  chapter: string
  sans: string[]
  comments: string[]
}

export function isMainPackLine(chapter: Chapter, line: PackLine): boolean {
  const main: string[] = []
  let node: TreeNode | undefined = chapter.tree[0]
  while (node) {
    main.push(node.san)
    node = node.children?.[0]
  }
  return line.chapterId === chapter.id
    && line.sans.length === main.length
    && line.sans.every((san, index) => san === main[index])
}

export type PackErrorKind = 'network' | 'http' | 'integrity' | 'format'

export class PackError extends Error {
  constructor(readonly kind: PackErrorKind) {
    super(kind)
  }
}

const base = () => import.meta.env.BASE_URL || './'
const url = (path: string) => `${base().replace(/\/$/, '')}/${path}`

export const catalogUrl = () => url('data/opening-catalog.json')
// A course keeps its filename across versions, so the version is part of the cache key:
// a service worker holding an old copy would otherwise fail the integrity check after an update.
export const packUrl = (entry: PackEntry) => url(`opening-packs/${entry.file}?v=${entry.version}`)

let cache: Promise<PackEntry[]> | null = null

/** The catalogue is tiny and fixed for an app version, so one fetch serves the whole session. */
export function loadCatalog(): Promise<PackEntry[]> {
  cache ??= fetch(catalogUrl())
    .then((r) => {
      if (!r.ok) throw new PackError('http')
      return r.json() as Promise<PackEntry[]>
    })
    .then((list) => {
      if (!Array.isArray(list) || list.some((e) => !e.id || !e.file || !e.sha256)) throw new PackError('format')
      return list
    })
    .catch((e: unknown) => {
      cache = null
      throw e instanceof PackError ? e : new PackError('network')
    })
  return cache
}

export function clearCatalogCache() {
  cache = null
}

async function sha256(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** A pack is only usable when its bytes match the catalogue; a stale file is never trusted. */
export async function loadPack(entry: PackEntry, signal?: AbortSignal): Promise<OpeningPack> {
  let response: Response
  try {
    response = await fetch(packUrl(entry), { signal })
  } catch (e) {
    throw e instanceof DOMException && e.name === 'AbortError' ? e : new PackError('network')
  }
  if (!response.ok) throw new PackError('http')
  const buffer = await response.arrayBuffer()
  if (buffer.byteLength !== entry.size || (await sha256(buffer)) !== entry.sha256) throw new PackError('integrity')
  let pack: OpeningPack
  try {
    pack = JSON.parse(new TextDecoder().decode(buffer)) as OpeningPack
  } catch {
    throw new PackError('format')
  }
  if (pack.format !== 'open-chess-opening-pack' || pack.id !== entry.id || pack.version < entry.version) throw new PackError('format')
  return pack
}

export function localized(text: LocalizedText | undefined, lang: Lang): string {
  if (!text) return ''
  return text[lang] ?? text.en
}

/** One study line per leaf, with the chapter's moves and comments preserved in order. */

export interface OpeningFamily {
  key: string
  family: string
  color: PackColor
  eco: string
  summary: PackEntry['summary']
  entries: PackEntry[]
}

export function groupByFamily(entries: PackEntry[]): OpeningFamily[] {
  const map = new Map<string, OpeningFamily>()
  for (const entry of entries) {
    const key = entry.family || entry.name
    const family = map.get(key) ?? {
      key,
      family: key,
      color: entry.color,
      eco: entry.eco,
      summary: entry.summary,
      entries: [],
    }
    family.entries.push(entry)
    map.set(key, family)
  }
  return [...map.values()]
    .map((f) => ({ ...f, entries: [...f.entries].sort((a, b) => (a.name > b.name ? 1 : -1)) }))
    .sort((a, b) => a.family.localeCompare(b.family))
}
export function packLines(pack: OpeningPack, lang: Lang): PackLine[] {
  const out: PackLine[] = []
  for (const chapter of pack.chapters) {
    const walk = (nodes: TreeNode[], sans: string[], comments: string[]) => {
      for (const node of nodes) {
        const nextSans = [...sans, node.san]
        const note = node.comment ? localized(node.comment, lang) : ''
        const nextComments = note ? [...comments, note] : comments
        if (node.children?.length) walk(node.children, nextSans, nextComments)
        else out.push({ id: `${chapter.id}-${out.length}`, chapterId: chapter.id, chapter: chapter.title, sans: nextSans, comments: nextComments })
      }
    }
    walk(chapter.tree ?? [], [], [])
  }
  return out
}

export function packToPgn(entry: PackEntry, pack: OpeningPack, lang: Lang): string {
  const blocks = [`[Event "${localized(pack.summary, lang)}"]`, `[Opening "${entry.name}"]`, `[ECO "${entry.eco}"]`, `[URL "${pack.source ?? ''}"]`]
  for (const line of packLines(pack, lang)) {
    const moves = line.sans.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san)).join(' ')
    blocks.push('', `${moves} *`)
  }
  return `${blocks.join('\n')}\n`
}
