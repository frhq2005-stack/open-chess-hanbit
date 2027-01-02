import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearCatalogCache,
  loadCatalog,
  loadPack,
  isMainPackLine,
  packLines,
  packToPgn,
  packUrl,
  PackError,
  type PackEntry,
  type OpeningPack,
} from './packCatalog'

const pack: OpeningPack = {
  format: 'open-chess-opening-pack',
  id: 'test',
  version: 1,
  name: 'Test Defence',
  eco: 'A00',
  color: 'w',
  summary: { en: 'A short test opening.', es: 'Una apertura de prueba.' },
  ideas: [{ en: 'Develop quickly.', es: 'Desarrolla rápido.' }],
  updated: '2026-12-17',
  chapters: [
    {
      id: 'chapter-1',
      title: 'Main line',
      tree: [{ san: 'e4', comment: { en: 'Claim the centre.' }, children: [{ san: 'e5' }] }],
    },
  ],
  ratingIndex: {},
  traps: [],
}

const body = JSON.stringify(pack)

async function digest(text: string) {
  const bytes = new TextEncoder().encode(text)
  const out = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(out)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function entry(): Promise<PackEntry> {
  return {
    id: pack.id,
    name: pack.name,
    family: pack.name,
    eco: pack.eco,
    color: pack.color,
    version: pack.version,
    size: new TextEncoder().encode(body).length,
    sha256: await digest(body),
    file: 'test.json',
    updated: pack.updated,
    summary: pack.summary,
    stats: {
      chapters: 1, positions: 3, branches: 0, lines: 1, moves: 2, trainable: 1,
      transpositions: 0, opponentPositions: 0, opponentLegal: 0, opponentCovered: 0,
      responseCoverage: 0, practicalCoverage: 0, traps: 0,
    },
  }
}

function mockFetch(r: Response) {
  vi.stubGlobal('fetch', vi.fn(async () => r))
}

afterEach(() => {
  vi.unstubAllGlobals()
  clearCatalogCache()
})

describe('opening pack catalogue', () => {
  it('busts the service-worker cache when a course version changes', async () => {
    const e = await entry()
    expect(packUrl(e)).toContain('opening-packs/test.json?v=1')
    expect(packUrl({ ...e, version: 2 })).toContain('opening-packs/test.json?v=2')
  })

  it('loads and caches the manifest', async () => {
    const e = await entry()
    mockFetch(new Response(JSON.stringify([e]), { status: 200 }))
    const first = await loadCatalog()
    const second = await loadCatalog()
    expect(first).toEqual([e])
    expect(second).toBe(first)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('rejects a non-ok manifest', async () => {
    mockFetch(new Response('', { status: 500 }))
    await expect(loadCatalog()).rejects.toEqual(new PackError('http'))
  })

  it('loads a pack whose bytes match the manifest', async () => {
    const e = await entry()
    mockFetch(new Response(body, { status: 200 }))
    await expect(loadPack(e)).resolves.toEqual(pack)
  })

  it('rejects a truncated pack and a hash mismatch as integrity errors', async () => {
    const e = await entry()
    mockFetch(new Response(`${body} `, { status: 200 }))
    await expect(loadPack(e)).rejects.toEqual(new PackError('integrity'))

    mockFetch(new Response(body.replace('Test Defence', 'Other Defence'), { status: 200 }))
    await expect(loadPack(e)).rejects.toEqual(new PackError('integrity'))
  })

  it('rejects a valid but malformed pack as a format error', async () => {
    const e = await entry()
    const bad = JSON.stringify({ ...pack, format: 'something-else' })
    mockFetch(new Response(bad, { status: 200 }))
    const badEntry = { ...e, size: new TextEncoder().encode(bad).length, sha256: await digest(bad) }
    await expect(loadPack(badEntry)).rejects.toEqual(new PackError('format'))
  })

  it('flattens lines with translated comments and writes numbered PGN', async () => {
    const lines = packLines(pack, 'es')
    expect(lines).toHaveLength(1)
    expect(lines[0].sans).toEqual(['e4', 'e5'])
    expect(lines[0].comments).toEqual(['Claim the centre.'])
    const e = await entry()
    const pgn = packToPgn(e, pack, 'en')
    expect(pgn).toContain('[ECO "A00"]')
    expect(pgn).toContain('1. e4 e5 *')
  })

  it('exposes every leaf in the main line and sideline tree for manual lessons', () => {
    const chapter = {
      id: 'branches',
      title: 'Branches',
      tree: [
        { san: 'Nf3', children: [{ san: 'd5' }, { san: 'Nf6' }] },
        { san: 'd4' },
      ],
    }
    const branchedPack = { ...pack, chapters: [chapter] }
    const lines = packLines(branchedPack, 'en')
    expect(lines.map((line) => line.sans)).toEqual([['Nf3', 'd5'], ['Nf3', 'Nf6'], ['d4']])
    expect(lines.filter((line) => isMainPackLine(chapter, line)).map((line) => line.sans)).toEqual([['Nf3', 'd5']])
  })
})
