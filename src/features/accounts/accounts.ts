import { kvGet, kvSet } from '../../db/db'
import { NotFoundError, RateLimitError } from '../import/sources'
import { ACCOUNT_SITES, RATING_KINDS, fetchRatings, type AccountRating, type AccountSite } from './accountsApi'
import { importRecentGames } from './recentGames'

export const ACCOUNTS_KEY = 'linked-accounts'
/** The APK checked at most every six hours on startup; no background timers are needed. */
export const AUTO_SYNC_INTERVAL = 6 * 60 * 60 * 1000

export interface LinkedAccounts {
  chesscom?: string
  lichess?: string
  autoSync: boolean
  lastSync?: number
  ratings?: Partial<Record<AccountSite, AccountRating>>
}

export type AccountError = 'notFound' | 'rateLimited' | 'failed' | 'offline' | 'games'

/** Old or hand-edited values must not be able to put arbitrary shapes into the UI or the sync engine. */
export function normalizeAccounts(raw: unknown): LinkedAccounts {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const out: LinkedAccounts = { autoSync: input.autoSync !== false }
  for (const site of ACCOUNT_SITES) {
    const value = input[site]
    if (typeof value === 'string' && value.trim()) out[site] = value.trim().slice(0, 40)
  }
  const stored = input.ratings && typeof input.ratings === 'object' ? (input.ratings as Record<string, unknown>) : {}
  const ratings: Partial<Record<AccountSite, AccountRating>> = {}
  for (const site of ACCOUNT_SITES) {
    const value = stored[site]
    if (!value || typeof value !== 'object') continue
    const row = value as Record<string, unknown>
    if (typeof row.username !== 'string') continue
    const clean: AccountRating = { username: row.username }
    for (const kind of RATING_KINDS) {
      const n = row[kind]
      if (typeof n === 'number' && Number.isFinite(n)) clean[kind] = n
    }
    ratings[site] = clean
  }
  if (Object.keys(ratings).length) out.ratings = ratings
  if (typeof input.lastSync === 'number' && Number.isFinite(input.lastSync) && input.lastSync > 0) out.lastSync = input.lastSync
  return out
}

export async function loadAccounts(): Promise<LinkedAccounts> {
  return normalizeAccounts(await kvGet<unknown>(ACCOUNTS_KEY, null))
}

export async function saveAccounts(accounts: LinkedAccounts): Promise<void> {
  await kvSet(ACCOUNTS_KEY, normalizeAccounts(accounts))
}

export async function linkAccount(site: AccountSite, username: string): Promise<LinkedAccounts> {
  const next = await loadAccounts()
  const name = typeof username === 'string' ? username.trim().slice(0, 40) : ''
  const ratings = { ...next.ratings }
  if (name) next[site] = name
  else {
    delete next[site]
    delete ratings[site]
  }
  next.ratings = ratings
  await saveAccounts(next)
  return next
}

export async function setAutoSync(autoSync: boolean): Promise<LinkedAccounts> {
  const next = { ...(await loadAccounts()), autoSync }
  await saveAccounts(next)
  return next
}

export function autoSyncDue(accounts: LinkedAccounts, now = Date.now()): boolean {
  if (!accounts.autoSync || (!accounts.chesscom && !accounts.lichess)) return false
  return !accounts.lastSync || now - accounts.lastSync >= AUTO_SYNC_INTERVAL
}

export interface SyncResult {
  accounts: LinkedAccounts
  error?: AccountError
  /** games added to the games list by this check */
  imported: number
}

export interface SyncOptions {
  online?: boolean
  now?: () => number
  fetchers?: Partial<Record<AccountSite, (username: string) => Promise<AccountRating>>>
  /** downloads a public account's recent games; injected by the tests */
  importGames?: (site: AccountSite, username: string) => Promise<number>
}

function errorOf(error: unknown, online: boolean): AccountError {
  if (!online) return 'offline'
  if (error instanceof NotFoundError) return 'notFound'
  if (error instanceof RateLimitError) return 'rateLimited'
  return 'failed'
}

/**
 * Refreshes public ratings, the check timestamp and the recent games of the linked accounts.
 * Games are only added (by external id, never rewritten); unlinked accounts are never touched.
 */
export async function syncAccounts(
  current: LinkedAccounts,
  target: AccountSite | 'all' = 'all',
  options: SyncOptions = {},
): Promise<SyncResult> {
  const online = options.online ?? (typeof navigator === 'undefined' ? true : navigator.onLine !== false)
  if (!online) return { accounts: current, error: 'offline', imported: 0 }
  const sites = target === 'all' ? ACCOUNT_SITES : [target]
  const ratings = { ...current.ratings }
  let error: AccountError | undefined
  let refreshed = false
  let imported = 0
  for (const site of sites) {
    const username = current[site]
    if (!username) continue
    try {
      const fetch = options.fetchers?.[site] ?? ((user: string) => fetchRatings(site, user))
      ratings[site] = await fetch(username)
      refreshed = true
    } catch (cause) {
      error = errorOf(cause, online)
      continue
    }
    // a rating is the sign the account exists; its games failing is its own, softer error
    try {
      imported += await (options.importGames ?? importRecentGames)(site, username)
    } catch {
      error = 'games'
    }
  }
  if (!refreshed) return { accounts: current, error, imported: 0 }
  const next = normalizeAccounts({ ...current, ratings, lastSync: (options.now ?? Date.now)() })
  await saveAccounts(next)
  return { accounts: next, error, imported }
}
