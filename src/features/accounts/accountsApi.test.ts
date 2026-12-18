import { afterEach, describe, expect, it, vi } from 'vitest'
import { NotFoundError, RateLimitError } from '../import/sources'
import { chesscomRatings, fetchRatings, lichessRatings } from './accountsApi'

afterEach(() => vi.unstubAllGlobals())

function respond(body: unknown, status = 200) {
  return vi.fn(async () => ({ status, ok: status >= 200 && status < 300, json: async () => body }) as Response)
}

describe('public account endpoints', () => {
  it('reads chess.com speed ratings from the last entry', async () => {
    const fetch = respond({
      rapid: { last: { rating: 1712 } },
      blitz: { last: { rating: 1800 } },
      puzzle: { last: { rating: 2001 } },
      daily: { last: { rating: 1300 } },
    })
    vi.stubGlobal('fetch', fetch)
    expect(await chesscomRatings(' Ana ') ).toEqual({ username: 'Ana', rapid: 1712, blitz: 1800, puzzle: 2001 })
    expect(fetch).toHaveBeenCalledWith('https://api.chess.com/pub/player/ana/stats', { signal: undefined })
  })

  it('reads Lichess perfs and keeps the canonical username', async () => {
    const fetch = respond({ username: 'ben', perfs: { rapid: { rating: 1810 }, classical: { rating: 1900 }, puzzle: { rating: 2200 } } })
    vi.stubGlobal('fetch', fetch)
    expect(await lichessRatings('Ben')).toEqual({ username: 'ben', rapid: 1810, classical: 1900, puzzle: 2200 })
    expect(fetch).toHaveBeenCalledWith('https://lichess.org/api/user/Ben', { signal: undefined })
  })

  it('dispatches to the right site', async () => {
    const fetch = respond({ username: 'ben' })
    vi.stubGlobal('fetch', fetch)
    await fetchRatings('lichess', 'Ben')
    expect(fetch).toHaveBeenCalledWith('https://lichess.org/api/user/Ben', { signal: undefined })
  })

  it('distinguishes missing, throttled and failed accounts', async () => {
    vi.stubGlobal('fetch', respond({}, 404))
    await expect(chesscomRatings('Ana')).rejects.toBeInstanceOf(NotFoundError)
    vi.stubGlobal('fetch', respond({}, 429))
    await expect(lichessRatings('Ben')).rejects.toBeInstanceOf(RateLimitError)
    vi.stubGlobal('fetch', respond({}, 500))
    await expect(chesscomRatings('Ana')).rejects.toThrow('api.chess.com 500')
  })

  it('drops malformed ratings instead of showing them', async () => {
    vi.stubGlobal('fetch', respond({ rapid: { last: { rating: 'fast' } }, blitz: { last: {} } }))
    expect(await chesscomRatings('Ana')).toEqual({ username: 'Ana' })
  })
})
