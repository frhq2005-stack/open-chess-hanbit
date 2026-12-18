import { test, expect } from '@playwright/test'

test('public accounts keep usernames, ratings and the auto-check choice', async ({ page }) => {
  await page.route('https://api.chess.com/pub/player/ana/stats', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rapid: { last: { rating: 1712 } } }) }),
  )
  await page.route(/lichess\.org\/api\/user\//, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ username: 'ben', perfs: { blitz: { rating: 1900 } } }) }),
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
  await page.reload()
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
