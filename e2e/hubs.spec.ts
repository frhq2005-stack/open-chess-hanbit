import { test, expect } from '@playwright/test'

test('the league and the variants are menu destinations: no back arrow to Play', async ({ page }) => {
  for (const [path, title] of [['/#/league', 'League'], ['/#/variants', 'Variants']]) {
    await page.goto(path)
    await expect(page.locator('main h1')).toHaveText(title)
    await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0)
  }
  // the clones screen is not in the menu: it keeps its way back
  await page.goto('/#/clones')
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible()
})

test('the source chosen in Import and in Clones survives a reload', async ({ page }) => {
  for (const path of ['/#/import', '/#/clones']) {
    await page.goto(path)
    await page.getByRole('radio', { name: 'Lichess' }).click()
    await expect(page).toHaveURL(/tab=lichess/)
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Lichess' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'chess.com' })).not.toBeChecked()
  }
})

test('Clones submits with Enter and a network failure offers Retry', async ({ page }) => {
  await page.route(/api\.chess\.com|lichess\.org/, (route) => route.abort())
  await page.goto('/#/clones')
  await page.getByLabel('Username').fill('someone')
  await page.getByLabel('Username').press('Enter')
  const alert = page.getByRole('alert').filter({ hasText: /Couldn't download the games/ })
  await expect(alert).toBeVisible()
  await expect(alert.getByRole('button', { name: 'Retry' })).toBeVisible()
  // a name that does not exist cannot be retried
  await page.unroute(/api\.chess\.com|lichess\.org/)
  await page.route(/api\.chess\.com/, (route) => route.fulfill({ status: 404, body: '{}' }))
  await alert.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'User not found' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0)
})

test('the daily puzzle on Home offers Retry when it cannot load', async ({ page }) => {
  await page.route('**/data/puzzles/**', (route) => route.abort())
  await page.goto('/#/')
  const alert = page.getByRole('alert').filter({ hasText: /Couldn't load puzzles/ })
  await expect(alert).toBeVisible()
  await page.unroute('**/data/puzzles/**')
  await alert.getByRole('button', { name: 'Retry' }).click()
  await expect(page.locator('main cg-board').first()).toBeVisible({ timeout: 30_000 })
})

test('rows inside a panel draw their focus ring inside, where the panel cannot clip it', async ({ page }) => {
  for (const [path, row] of [['/#/lessons', 'main a[href*="/lessons/create"]'], ['/#/goals', 'main a[href*="puzzles/rated"]']]) {
    await page.goto(path)
    await expect(page.locator('main h1')).toBeVisible()
    // a key press first, so the focus that follows counts as keyboard focus
    await page.keyboard.press('Shift')
    const link = page.locator(row)
    await link.focus()
    await expect(link).toBeFocused()
    const expectedOffset = path === '/#/lessons' ? '2px' : '-2px'
    expect(await link.evaluate((el) => getComputedStyle(el).outlineOffset), path).toBe(expectedOffset)
  }
})

test('the tab chosen in Openings survives a reload', async ({ page }) => {
  await page.goto('/#/openings')
  await page.getByRole('radio', { name: 'Repertoire' }).click()
  await expect(page).toHaveURL(/tab=repertoire/)
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Repertoire' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Explorer' })).not.toBeChecked()
})

test('the opening library lists courses, opens one and keeps its tab after a reload', async ({ page }) => {
  await page.goto('/#/openings')
  await page.getByRole('radio', { name: 'Learn' }).click()
  await expect(page).toHaveURL(/tab=library/)
  await expect(page.getByRole('heading', { name: 'Opening library' })).toBeVisible()
  const course = page.locator('li', { hasText: 'Italian Game' }).first()
  await expect(course).toBeVisible({ timeout: 15_000 })
  await course.getByRole('button', { name: 'Study' }).click()
  await expect(page.getByText(/A classical open game/).first()).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Learn' })).toBeChecked()
})

test('the opening explorer offers Retry when its stats cannot be loaded', async ({ page }) => {
  await page.goto('/#/settings')
  await page.getByLabel('Lichess token (optional)').fill('e2e-token')
  await page.route(/explorer\.lichess\.ovh/, (route) => route.abort())
  await page.goto('/#/openings')
  await page.getByRole('radio', { name: 'Masters' }).click()
  const alert = page.getByRole('alert').filter({ hasText: /Couldn't load Lichess stats/ })
  await expect(alert).toBeVisible()
  // the named continuations stay underneath as the fallback
  await expect(page.getByRole('button', { name: /^e4/ }).first()).toBeVisible()

  await page.unroute(/explorer\.lichess\.ovh/)
  await page.route(/explorer\.lichess\.ovh/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ white: 600, draws: 300, black: 100, moves: [{ uci: 'c2c4', san: 'c4', white: 60, draws: 30, black: 10, averageRating: 2400 }] }),
    }),
  )
  await alert.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /Couldn't load Lichess stats/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /c4/ }).first()).toBeVisible()
})

test('the navigation is grouped as Play, Learn, Progress and Settings', async ({ page }) => {
  await page.goto('/#/')
  const more = page.getByRole('button', { name: 'More' })
  if (await more.isVisible()) {
    // the phone layout: the More sheet carries the groups
    await more.click()
    const sheet = page.locator('#more-menu')
    for (const name of ['Play', 'Learn', 'Progress', 'Settings']) {
      await expect(sheet.getByText(name, { exact: true }).first()).toBeVisible()
    }
    await expect(sheet.getByRole('link', { name: 'Settings' })).toBeVisible()
    await page.keyboard.press('Escape')
  } else {
    // the desktop rail carries them, with Settings kept at the bottom
    const rail = page.locator('nav:visible').first()
    for (const name of ['Play', 'Learn', 'Progress', 'Settings']) {
      await expect(rail.getByText(name, { exact: true }).first()).toBeVisible()
    }
  }
})
