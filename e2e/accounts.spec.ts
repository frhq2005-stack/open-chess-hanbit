import { test, expect } from '@playwright/test'

test('public accounts keep usernames, ratings and the auto-check choice', async ({ page }) => {
  const chesscomGame = {
    url: 'https://www.chess.com/game/live/1',
    pgn: '[Event "Live Chess"]\n[Site "Chess.com"]\n[Date "2026.12.01"]\n[White "Ana"]\n[Black "Ben"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0',
    rules: 'chess',
    end_time: 1_800_000_000,
    time_control: '600',
    white: { username: 'Ana', rating: 1700, result: 'win' },
    black: { username: 'Ben', rating: 1600, result: 'resigned' },
  }
  const lichessGame = {
    id: 'abcd1234',
    variant: 'standard',
    status: 'resign',
    winner: 'white',
    createdAt: 1_799_000_000_000,
    clock: { initial: 300, increment: 3 },
    players: { white: { user: { name: 'Cara' }, rating: 1500 }, black: { user: { name: 'Ben' }, rating: 1450 } },
    pgn: '[Event "Lichess"]\n[Site "https://lichess.org/abcd1234"]\n[White "Cara"]\n[Black "Ben"]\n[Result "1-0"]\n\n1. d4 d5 2. c4 e6 3. Nc3 Nf6 1-0',
  }
  await page.route('https://api.chess.com/pub/player/ana/stats', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rapid: { last: { rating: 1712 } } }) }),
  )
  await page.route(/lichess\.org\/api\/user\//, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ username: 'ben', perfs: { blitz: { rating: 1900 } } }) }),
  )
  // the recent games behind the same accounts
  const archive = 'https://api.chess.com/pub/player/ana/games/2026/12'
  await page.route(/api\.chess\.com\/pub\/player\/ana\/games\/archives/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ archives: [archive] }) }),
  )
  await page.route(archive, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ games: [chesscomGame] }) }),
  )
  await page.route(/lichess\.org\/api\/games\/user\//, (route) =>
    route.fulfill({ status: 200, contentType: 'application/x-ndjson', body: JSON.stringify(lichessGame) + '\n' }),
  )
  await page.goto('/#/goals')
  await expect(page.getByRole('heading', { name: 'Your accounts' })).toBeVisible({ timeout: 15_000 })
  // turn automatic checks off so only the explicit button fetches
  await page.getByRole('switch', { name: 'Check automatically' }).click()
  await page.locator('[data-site="chesscom"] [data-account="chesscom"]').fill('Ana')
  await page.locator('[data-site="chesscom"]').getByRole('button', { name: 'Save' }).click()
  await page.locator('[data-site="lichess"] [data-account="lichess"]').fill('Ben')
  await page.locator('[data-site="lichess"]').getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'Sync both' }).click()
  await expect(page.locator('[data-ratings="chesscom"]')).toContainText('Rapid 1712')
  await expect(page.locator('[data-ratings="lichess"]')).toContainText('Blitz 1900')
  // the two recent games were added to the games list
  await expect(page.getByText('2 games imported')).toBeVisible()
  await page.goto('/#/games')
  await expect(page.getByText('Cara').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Ana').first()).toBeVisible()
  await page.goto('/#/goals')
  await expect(page.locator('[data-account="chesscom"]')).toHaveValue('Ana')
  await expect(page.locator('[data-account="lichess"]')).toHaveValue('Ben')
  await expect(page.locator('[data-ratings="chesscom"]')).toContainText('1712')
  await expect(page.getByRole('switch', { name: 'Check automatically' })).not.toBeChecked()
})

test('the accounts panel explains being offline', async ({ page }) => {
  await page.goto('/#/goals')
  await expect(page.getByRole('heading', { name: 'Your accounts' })).toBeVisible({ timeout: 15_000 })
  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await expect(page.getByText('You are offline. The accounts will be checked when you are back online.')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.getByText('You are offline. The accounts will be checked when you are back online.')).toHaveCount(0)
})
