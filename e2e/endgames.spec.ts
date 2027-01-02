import { test, expect, type Page } from '@playwright/test'

async function clickSquare(page: Page, sq: string) {
  const box = (await page.locator('cg-board').first().boundingBox())!
  const size = box.width / 8
  await page.mouse.click(box.x + size * ('abcdefgh'.indexOf(sq[0]) + 0.5), box.y + size * (7 - (Number(sq[1]) - 1) + 0.5))
}

async function move(page: Page, from: string, to: string) {
  await clickSquare(page, from)
  await clickSquare(page, to)
}

test('the endgame catalogue opens a lesson and its first puzzle is solved on the board', async ({ page }) => {
  await page.goto('/#/endgames')
  await expect(page.locator('main h1')).toHaveText('Endgames')
  const lesson = page.locator('main').getByText('Queen checkmate', { exact: true })
  await expect(lesson).toBeVisible()
  await page.getByRole('link', { name: 'Level 1' }).first().click()
  await expect(page).toHaveURL(/#\/endgames\/queen-checkmate\?level=1/)
  await expect(page.locator('main h1')).toHaveText('Finish the job')
  // 7k/8/5K2/6Q1/8/8/8/8 w: Qg5-g7 is mate
  await move(page, 'g5', 'g7')
  await expect(page.getByText('Goal achieved!')).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText('Completed!')).toBeVisible()
  await page.getByRole('link', { name: 'All endgames' }).click()
  await expect(page).toHaveURL(/#\/endgames$/)
})

test('queen-versus-king lesson boxes the king safely, approaches, and finishes with supported mate', async ({ page }) => {
  await page.goto('/#/endgames/queen-checkmate')
  await expect(page.locator('main h1')).toHaveText('Queen checkmate')
  const solution = page.getByRole('button', { name: 'Solution' })
  await expect(solution).toBeEnabled()
  await page.locator('.board-spotlight').click({ position: { x: 1, y: 1 } })

  const blackKing = page.locator('cg-board piece.black.king')
  for (const [index, [from, to]] of [
    ['d1', 'd3'],
    ['d3', 'd4'],
    ['d4', 'd5'],
    ['d5', 'd6'],
  ].entries()) {
    const kingPosition = await blackKing.getAttribute('style')
    await move(page, from, to)
    if (index < 3) {
      await expect.poll(() => blackKing.getAttribute('style')).not.toBe(kingPosition)
    }
  }
  await expect(page.getByText('Well done!')).toBeVisible({ timeout: 10_000 })

  await page.getByRole('button', { name: 'Next' }).click()
  await expect(solution).toBeEnabled()
  await move(page, 'e1', 'e2')
  await expect(page.getByText('Well done!')).toBeVisible({ timeout: 10_000 })

  await page.getByRole('button', { name: 'Next' }).click()
  await expect(solution).toBeEnabled()
  await move(page, 'b6', 'b7')
  await expect(page.getByText('Well done!')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(/Qb7 is checkmate/)).toBeVisible()
})

test('queen lesson header, board, and actions fit 320x640 and 360x640', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 })
    await page.goto('/#/endgames/queen-checkmate')
    await expect(page.locator('main h1')).toHaveText('Queen checkmate')
    const header = await page.locator('main h1').boundingBox()
    const board = await page.locator('cg-board').boundingBox()
    const retry = await page.getByRole('button', { name: 'Retry' }).boundingBox()
    expect(header && header.y).toBeGreaterThanOrEqual(0)
    expect(board && board.y + board.height).toBeLessThanOrEqual(640)
    expect(retry && retry.y + retry.height).toBeLessThanOrEqual(640)
  }
})
