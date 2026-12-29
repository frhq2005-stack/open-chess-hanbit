import { test, expect, type Page } from '@playwright/test'

async function moveOnBoard(page: Page, from: string, to: string) {
  const board = page.locator('main cg-board').first()
  const bounds = await board.boundingBox()
  if (!bounds) throw new Error('The opening builder board is not visible')
  const point = (square: string) => ({
    x: bounds.x + (square.charCodeAt(0) - 96.5) * bounds.width / 8,
    y: bounds.y + (8.5 - Number(square[1])) * bounds.height / 8,
  })
  const origin = point(from)
  const destination = point(to)
  await page.mouse.move(origin.x, origin.y)
  await page.mouse.down()
  await page.mouse.move(destination.x, destination.y, { steps: 4 })
  await page.mouse.up()
  await page.waitForTimeout(200)
}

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
  for (const [path, row] of [['/#/lessons', 'main a[href*="/openings/create"]'], ['/#/goals', 'main a[href*="puzzles/rated"]']]) {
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
  await page.getByRole('tab', { name: /^Traps/ }).click()
  await expect(page).toHaveURL(/tab=traps/)
  await page.reload()
  await expect(page).toHaveURL(/tab=traps/)
  await page.getByRole('button', { name: /Sicilian Defense \(Smith-Morra Gambit\)/ }).click()
  await expect(page.getByText(/Learn as/).first()).toBeVisible({ timeout: 15_000 })
})

test('manual openings are validated, saved, playable, and portable', async ({ page }) => {
  await page.goto('/#/openings')
  await page.getByRole('link', { name: 'Add opening' }).click()
  await page.getByLabel('Opening name').fill('Italian Game')
  await page.getByLabel('This opening is for').selectOption('w')
  for (const [from, to] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'c4']]) {
    await moveOnBoard(page, from, to)
  }
  await page.getByRole('button', { name: 'Opening details' }).click()
  await page.getByLabel('ECO code (optional)').fill('C50')
  await page.getByLabel('Plan or ideas (optional)').fill('Develop quickly and prepare for the center.')
  await page.getByLabel('Line name (optional)').fill('Classical setup')
  await page.getByLabel('Your move-by-move notes').fill('Claim the center.\\nMeet the center.\\nDevelop the knight.')
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: '2... Nc6' }).click()
  await page.getByRole('button', { name: 'Branch from here' }).click()
  await page.getByRole('button', { name: 'Opening details' }).click()
  await page.getByLabel('Line name (optional)').fill('Ruy Lopez')
  await page.getByRole('button', { name: 'Close' }).click()
  await moveOnBoard(page, 'f1', 'b5')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Italian Game' })).toBeVisible()
  await expect(page.getByText('Ruy Lopez')).toBeVisible()

  await page.getByText('Backup & restore').click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('hanbit-manual-openings.json')
  const path = await download.path()
  if (!path) throw new Error('The JSON export did not produce a file')
  await page.locator('input[type="file"]').setInputFiles(path)
  await expect(page.getByText(/Imported 1 opening/)).toBeVisible()

  await page.locator('a[href*="/openings/mine/"]').first().click()
  await expect(page.locator('main h1')).toContainText('Italian Game')
  await expect(page.locator('main cg-board').first()).toBeVisible({ timeout: 15_000 })
})

test('the opening hub hides bundled courses while retaining manual creation and traps', async ({ page }) => {
  await page.goto('/#/openings')
  await expect(page.getByRole('link', { name: 'Add opening' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Study' })).toHaveCount(0)
  await expect(page.locator('a[href*="/openings/lesson/"]')).toHaveCount(0)
  await page.getByRole('tab', { name: /^Traps/ }).click()
  await expect(page.getByRole('button', { name: /Sicilian Defense \(Smith-Morra Gambit\)/ })).toBeVisible()
})

test('a trap lesson teaches the trap by default and offers a refutation mode', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('/#/openings?tab=traps')
    await page.getByRole('button', { name: /Sicilian Defense \(Smith-Morra Gambit\)/ }).click()
    await page.getByRole('link', { name: 'Learn the trap' }).first().click()
    const learn = page.getByRole('button', { name: 'Learn the trap' })
    const refute = page.getByRole('button', { name: 'Refute' })
    await expect(learn).toHaveAttribute('aria-pressed', 'true')
    const board = page.locator('main cg-board').first()
    await expect(board).toBeVisible()
    await expect(page.locator('html').evaluate((element) => element.scrollWidth)).resolves.toBeLessThanOrEqual(width)
    const bounds = await board.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(640)
    const actionDock = page.locator('.board-shell__actions')
    await expect(actionDock.getByRole('button', { name: 'Learn the trap' })).toBeVisible()
    await expect(actionDock.getByRole('button', { name: 'Refute' })).toBeVisible()
    const dockBounds = await actionDock.boundingBox()
    const shellBounds = await page.locator('.board-shell').boundingBox()
    expect(dockBounds).not.toBeNull()
    expect(shellBounds).not.toBeNull()
    expect(dockBounds!.y + dockBounds!.height).toBeLessThanOrEqual(shellBounds!.y + shellBounds!.height)
    const originalTop = bounds!.y
    await refute.click()
    await expect(refute).toHaveAttribute('aria-pressed', 'true')
    await expect(learn).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(async () => (await board.boundingBox())?.y).toBe(originalTop)
  }
})

test('the trap refutation board keeps move hitboxes aligned and its action dock visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#/traps/sicilian-siberian-trap')
  const learn = page.getByRole('button', { name: 'Learn the trap' })
  const refute = page.getByRole('button', { name: 'Refute' })
  await expect(learn).toHaveAttribute('aria-pressed', 'true')
  await refute.click()
  const board = page.locator('main cg-board').first()
  await expect(board).toBeVisible()
  const initialBounds = await board.boundingBox()
  expect(initialBounds).not.toBeNull()
  expect(initialBounds!.width).toBeGreaterThanOrEqual(250)
  const drawControl = await page.getByRole('button', { name: 'Draw', exact: true }).boundingBox()
  const actionDock = await page.locator('.board-shell__actions').boundingBox()
  expect(drawControl).not.toBeNull()
  expect(actionDock).not.toBeNull()
  expect(drawControl!.y + drawControl!.height).toBeLessThanOrEqual(actionDock!.y)

  for (const [from, to] of [
    ['e2', 'e4'], ['d2', 'd4'], ['c2', 'c3'], ['b1', 'c3'], ['g1', 'f3'],
    ['f1', 'c4'], ['e1', 'g1'], ['d1', 'e2'], ['c3', 'b5'],
  ]) {
    await moveOnBoard(page, from, to)
    await page.waitForTimeout(700)
    const currentBounds = await board.boundingBox()
    expect(currentBounds).not.toBeNull()
    expect(currentBounds!.y).toBe(initialBounds!.y)
    await expect(refute).toBeVisible()
  }

  await expect(page.locator('.board-shell__actions').getByRole('button', { name: 'Retry' })).toBeVisible()
  const actions = await page.locator('.board-shell__actions').boundingBox()
  const shell = await page.locator('.board-shell').boundingBox()
  expect(actions).not.toBeNull()
  expect(shell).not.toBeNull()
  expect(actions!.y + actions!.height).toBeLessThanOrEqual(shell!.y + shell!.height)
})

test('the opening hub fits phone widths and tucks backup controls away', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('/#/openings')
    await expect(page.getByRole('link', { name: 'Add opening' })).toBeVisible()
    await expect(page.locator('html').evaluate((element) => element.scrollWidth)).resolves.toBeLessThanOrEqual(width)
    await expect(page.getByRole('button', { name: 'Export JSON' })).toBeHidden()
    await page.getByText('Backup & restore').click()
    const exportButton = page.getByRole('button', { name: 'Export JSON' })
    await expect(exportButton).toBeVisible()
    const bounds = await exportButton.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(640)
    await page.getByText('Backup & restore').click()
  }
})

test('manual opening flow fits 320x640 and 360x640 viewports', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('/#/openings/create')
    const name = page.getByLabel('Opening name')
    await expect(name).toHaveCSS('border-left-width', '2px')
    expect((await name.boundingBox())?.height).toBeGreaterThanOrEqual(40)
    await name.fill(`Phone opening ${width}`)
    const board = page.locator('main cg-board').first()
    const boardBounds = await board.boundingBox()
    expect(boardBounds).not.toBeNull()
    expect(boardBounds!.width).toBeGreaterThanOrEqual(210)
    const drawControl = await page.getByRole('button', { name: 'Draw', exact: true }).boundingBox()
    const moveTree = await page.locator('.board-shell__context').boundingBox()
    expect(drawControl).not.toBeNull()
    expect(moveTree).not.toBeNull()
    expect(drawControl!.y + drawControl!.height).toBeLessThanOrEqual(moveTree!.y)
    await page.getByRole('button', { name: 'Draw', exact: true }).click()
    const clearDrawings = page.getByRole('button', { name: 'Clear' })
    await clearDrawings.scrollIntoViewIfNeeded()
    await clearDrawings.click()
    await page.getByRole('button', { name: 'Draw', exact: true }).click()
    for (const [from, to] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6']]) {
      await moveOnBoard(page, from, to)
    }
    await page.getByRole('button', { name: 'Save' }).click()
    const link = page.locator('a[href*="/openings/mine/"]').first()
    await expect(link).toBeVisible()
    await expect(page.locator('html').evaluate((element) => element.scrollWidth)).resolves.toBeLessThanOrEqual(width)
    await link.click()
    await expect(board).toBeVisible()
    const bounds = await board.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(640)
  }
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
