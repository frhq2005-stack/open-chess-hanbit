import { NotFoundError, RateLimitError } from '../import/sources'

export const ACCOUNT_SITES = ['chesscom', 'lichess'] as const
export type AccountSite = (typeof ACCOUNT_SITES)[number]

export const RATING_KINDS = ['rapid', 'classical', 'blitz', 'bullet', 'puzzle'] as const
export type RatingKind = (typeof RATING_KINDS)[number]

/** Only the public profile numbers we show; a username is kept so old values can be recognised. */
export type AccountRating = { username: string } & Partial<Record<RatingKind, number>>

async function get(url: string, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(url, { signal })
  if (res.status === 404) throw new NotFoundError()
  if (res.status === 429) throw new RateLimitError()
  if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`)
  return res
}

function rating(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** Public Chess.com stats: each speed has a `last` entry with the current rating. */
export async function chesscomRatings(username: string, signal?: AbortSignal): Promise<AccountRating> {
  const name = username.trim()
  const res = await get(`https://api.chess.com/pub/player/${encodeURIComponent(name.toLowerCase())}/stats`, signal)
  const data = (await res.json()) as Record<string, { last?: { rating?: number } }>
  const out: AccountRating = { username: name }
  for (const kind of RATING_KINDS) {
    const value = rating(data[kind]?.last?.rating)
    if (value !== undefined) out[kind] = value
  }
  return out
}

/** Public Lichess user endpoint: ratings live under `perfs`. */
export async function lichessRatings(username: string, signal?: AbortSignal): Promise<AccountRating> {
  const res = await get(`https://lichess.org/api/user/${encodeURIComponent(username.trim())}`, signal)
  const data = (await res.json()) as { username?: string; perfs?: Record<string, { rating?: number }> }
  const out: AccountRating = { username: data.username ?? username.trim() }
  for (const kind of RATING_KINDS) {
    const value = rating(data.perfs?.[kind]?.rating)
    if (value !== undefined) out[kind] = value
  }
  return out
}

export function fetchRatings(site: AccountSite, username: string, signal?: AbortSignal): Promise<AccountRating> {
  return site === 'chesscom' ? chesscomRatings(username, signal) : lichessRatings(username, signal)
}
