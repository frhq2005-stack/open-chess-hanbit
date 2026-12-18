import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteGame } from '../import/sources'

vi.mock('../import/sources', () => ({
  chesscomArchives: vi.fn(),
  chesscomMonth: vi.fn(),
  lichessGames: vi.fn(),
  importedIds: vi.fn(),
  importRemote: vi.fn(),
}))

import { chesscomArchives, chesscomMonth, importRemote, importedIds, lichessGames } from '../import/sources'
import { RECENT_GAMES, importRecentGames } from './recentGames'

const game = (id: string, date = 0): RemoteGame => ({
  externalId: id,
  source: 'chesscom',
  pgn: '1. e4 e5 *',
  white: 'Ana',
  black: 'Ben',
  result: '1-0',
  date,
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(importedIds).mockResolvedValue(new Set())
  vi.mocked(importRemote).mockResolvedValue({} as never)
})

describe('recent games of an account', () => {
  it('keeps only the newest games of the latest chess.com month', async () => {
    vi.mocked(chesscomArchives).mockResolvedValue(['https://api.chess.com/pub/player/ana/games/2026/12', 'https://api.chess.com/pub/player/ana/games/2026/11'])
    const month = Array.from({ length: 40 }, (_, i) => game(`g${i}`, i))
    vi.mocked(chesscomMonth).mockResolvedValue(month)
    expect(await importRecentGames('chesscom', 'Ana')).toBe(RECENT_GAMES)
    expect(chesscomMonth).toHaveBeenCalledWith('https://api.chess.com/pub/player/ana/games/2026/12', undefined)
    const imported = vi.mocked(importRemote).mock.calls.map(([g]) => g.externalId)
    expect(imported).toHaveLength(RECENT_GAMES)
    expect(imported[0]).toBe('g39')
    expect(imported).not.toContain('g9')
  })

  it('skips the games already saved and returns how many were added', async () => {
    vi.mocked(chesscomArchives).mockResolvedValue(['https://api.chess.com/pub/player/ana/games/2026/12'])
    vi.mocked(chesscomMonth).mockResolvedValue([game('a'), game('b'), game('c')])
    vi.mocked(importedIds).mockResolvedValue(new Set(['a', 'c']))
    expect(await importRecentGames('chesscom', 'Ana')).toBe(1)
    expect(vi.mocked(importRemote).mock.calls.map(([g]) => g.externalId)).toEqual(['b'])
    expect(importRemote).toHaveBeenCalledWith(expect.objectContaining({ externalId: 'b' }), 'Ana')
  })

  it('imports nothing when the account has no archive yet', async () => {
    vi.mocked(chesscomArchives).mockResolvedValue([])
    expect(await importRecentGames('chesscom', 'Ana')).toBe(0)
    expect(chesscomMonth).not.toHaveBeenCalled()
    expect(importRemote).not.toHaveBeenCalled()
  })

  it('asks Lichess for one page of recent games', async () => {
    vi.mocked(lichessGames).mockResolvedValue({ games: [{ ...game('lichess:x'), source: 'lichess' }] })
    expect(await importRecentGames('lichess', 'Ben')).toBe(1)
    expect(lichessGames).toHaveBeenCalledWith('Ben', undefined, undefined, RECENT_GAMES)
    expect(importRemote).toHaveBeenCalledWith(expect.objectContaining({ externalId: 'lichess:x' }), 'Ben')
  })
})
