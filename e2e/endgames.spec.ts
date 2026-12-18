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
