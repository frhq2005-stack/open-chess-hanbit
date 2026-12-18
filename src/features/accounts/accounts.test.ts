import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NotFoundError, RateLimitError } from '../import/sources'

const { kv } = vi.hoisted(() => ({ kv: new Map<string, unknown>() }))
vi.mock('../../db/db', () => ({
  kvGet: async <T>(id: string, fallback: T) => (kv.has(id) ? (kv.get(id) as T) : fallback),
  kvSet: async <T>(id: string, value: T) => {
    kv.set(id, value)
  },
}))

vi.mock('./recentGames', () => ({ importRecentGames: vi.fn(async () => 0) }))

import {
  ACCOUNTS_KEY,
  autoSyncDue,
  linkAccount,
  loadAccounts,
  normalizeAccounts,
  setAutoSync,
  syncAccounts,
} from './accounts'

const now = 1_800_000_000_000

beforeEach(() => kv.clear())

describe('linked accounts', () => {
  it('normalises old values without inventing fields', () => {
    expect(normalizeAccounts(null)).toEqual({ autoSync: true })
    expect(
      normalizeAccounts({
        chesscom: '  Ana  ',
        lichess: 'x'.repeat(60),
        autoSync: false,
        lastSync: -1,
        ratings: {
          chesscom: { username: 'Ana', rapid: 1700, blitz: 'bad', puzzle: Infinity },
          lichess: { rapid: 1500 },
        },
      }),
    ).toEqual({
      chesscom: 'Ana',
      lichess: 'x'.repeat(40),
      autoSync: false,
      ratings: { chesscom: { username: 'Ana', rapid: 1700 } },
    })
  })

  it('stores usernames in kv and clears a rating when unlinked', async () => {
    await linkAccount('chesscom', 'Ana')
    await linkAccount('lichess', 'Ben')
    expect(kv.get(ACCOUNTS_KEY)).toMatchObject({ chesscom: 'Ana', lichess: 'Ben' })
    await syncAccounts(await loadAccounts(), 'chesscom', {
      now: () => now,
      fetchers: { chesscom: async () => ({ username: 'Ana', rapid: 1720 }) },
    })
    expect(await linkAccount('chesscom', '')).toMatchObject({ lichess: 'Ben', ratings: {} })
    expect(await loadAccounts()).toMatchObject({ lichess: 'Ben', autoSync: true })
    expect((await loadAccounts()).ratings).toBeUndefined()
  })

  it('checks automatically at most every six hours', () => {
    const account = normalizeAccounts({ chesscom: 'Ana', lastSync: now - 6 * 60 * 60 * 1000 })
    expect(autoSyncDue(account, now)).toBe(true)
    expect(autoSyncDue(account, now - 1)).toBe(false)
    expect(autoSyncDue({ ...account, autoSync: false }, now)).toBe(false)
    expect(autoSyncDue({ autoSync: true }, now)).toBe(false)
  })

  it('refreshes public ratings and the timestamp without touching game rows', async () => {
    const fetchers = {
      chesscom: vi.fn(async () => ({ username: 'Ana', rapid: 1700 })),
      lichess: vi.fn(async () => ({ username: 'Ben', blitz: 1900 })),
    }
    const result = await syncAccounts(normalizeAccounts({ chesscom: 'Ana', lichess: 'Ben' }), 'all', {
      now: () => now,
      fetchers,
    })
    expect(result.error).toBeUndefined()
    expect(result.accounts.lastSync).toBe(now)
    expect(result.accounts.ratings?.chesscom?.rapid).toBe(1700)
    expect(result.accounts.ratings?.lichess?.blitz).toBe(1900)
    expect(fetchers.chesscom).toHaveBeenCalledWith('Ana')
    expect(kv.has(ACCOUNTS_KEY)).toBe(true)
    expect([...kv.keys()]).toEqual([ACCOUNTS_KEY])
  })

  it('keeps a partial result and reports the last failure', async () => {
    const result = await syncAccounts(normalizeAccounts({ chesscom: 'Ana', lichess: 'Ben' }), 'all', {
      now: () => now,
      fetchers: {
        chesscom: async () => ({ username: 'Ana', rapid: 1600 }),
        lichess: async () => {
          throw new RateLimitError()
        },
      },
    })
    expect(result.error).toBe('rateLimited')
    expect(result.accounts.ratings?.chesscom?.rapid).toBe(1600)
    expect(result.accounts.lastSync).toBe(now)
  })

  it('maps not found, rate limits and other failures to translated keys', async () => {
    const base = normalizeAccounts({ chesscom: 'Ana' })
    const one = async (error: unknown) =>
      syncAccounts(base, 'chesscom', {
        now: () => now,
        fetchers: {
          chesscom: async () => {
            throw error
          },
        },
      })
    expect((await one(new NotFoundError())).error).toBe('notFound')
    expect((await one(new RateLimitError())).error).toBe('rateLimited')
    expect((await one(new Error('boom'))).error).toBe('failed')
    expect((await one(new Error('boom'))).accounts).toEqual(base)
  })

  it('does not call the network while offline', async () => {
    const fetchers = { chesscom: vi.fn(async () => ({ username: 'Ana' })) }
    const result = await syncAccounts(normalizeAccounts({ chesscom: 'Ana' }), 'all', { online: false, fetchers })
    expect(result.error).toBe('offline')
    expect(fetchers.chesscom).not.toHaveBeenCalled()
    expect(kv.size).toBe(0)
  })

  it('imports recent games and reports a games-only failure', async () => {
    const importGames = vi.fn(async () => 3)
    const result = await syncAccounts(normalizeAccounts({ chesscom: 'Ana' }), 'chesscom', {
      now: () => now,
      fetchers: { chesscom: async () => ({ username: 'Ana', rapid: 1600 }) },
      importGames,
    })
    expect(result.imported).toBe(3)
    expect(result.error).toBeUndefined()
    expect(importGames).toHaveBeenCalledWith('chesscom', 'Ana')

    const failing = await syncAccounts(normalizeAccounts({ chesscom: 'Ana' }), 'chesscom', {
      now: () => now,
      fetchers: { chesscom: async () => ({ username: 'Ana', rapid: 1600 }) },
      importGames: async () => {
        throw new Error('boom')
      },
    })
    expect(failing.error).toBe('games')
    expect(failing.imported).toBe(0)
    // the rating still arrived, so it is kept
    expect(failing.accounts.ratings?.chesscom?.rapid).toBe(1600)
    expect(failing.accounts.lastSync).toBe(now)
  })

  it('persists the automatic-check choice', async () => {
    await setAutoSync(false)
    expect(await loadAccounts()).toEqual({ autoSync: false })
  })
})
