import { chesscomArchives, chesscomMonth, importRemote, importedIds, lichessGames } from '../import/sources'
import type { AccountSite } from './accountsApi'

/** How many recent games one account brings in per check, as the 0.15.1 app did. */
export const RECENT_GAMES = 30

/**
 * Downloads the newest finished games of a public account and stores the ones not saved yet.
 * Only new rows are written: an already imported game is left exactly as it is.
 * Returns how many games were added.
 */
export async function importRecentGames(site: AccountSite, username: string, signal?: AbortSignal): Promise<number> {
  const games =
    site === 'chesscom'
      ? await newestChesscom(username, signal)
      : (await lichessGames(username, undefined, signal, RECENT_GAMES)).games
  const have = await importedIds(games.map((g) => g.externalId))
  let imported = 0
  for (const g of games) {
    if (have.has(g.externalId)) continue
    await importRemote(g, username)
    imported++
  }
  return imported
}

/** The latest month archive holds the newest games; only its 30 newest are wanted. */
async function newestChesscom(username: string, signal?: AbortSignal) {
  const [latest] = await chesscomArchives(username, signal)
  if (!latest) return []
  const games = await chesscomMonth(latest, signal)
  return games.sort((a, b) => b.date - a.date).slice(0, RECENT_GAMES)
}
