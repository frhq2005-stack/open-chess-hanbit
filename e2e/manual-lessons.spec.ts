import { test, expect } from '@playwright/test'

test('create and reopen a personal lesson from an opening line', { tag: '@mobile' }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#/lessons/create')
  await expect(page.getByRole('heading', { name: 'Create your lesson' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/#/lessons')
  await page.getByRole('link', { name: /Create an opening lesson/ }).click()
  const opening = page.getByLabel('Opening')
  const italian = opening.locator('option').filter({ hasText: 'Italian Game' }).first()
  await opening.selectOption((await italian.getAttribute('value'))!)
  await expect(page.locator('select').nth(1)).toHaveValue(/.+/)
  await page.getByLabel('Lesson title').fill('My Italian plan')
  await page.locator('textarea').first().fill('Keep control of the center.')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page).toHaveURL(/#\/lessons\/mine\//)
  await expect(page.locator('main h1')).toHaveText('My Italian plan')
  await expect(page.locator('cg-board')).toBeVisible()
  await expect(page.getByText('Keep control of the center.')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)

  await page.reload()
  await expect(page.locator('main h1')).toHaveText('My Italian plan')
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.locator('a[href*="/lessons/mine/"]').filter({ hasText: 'My Italian plan' })).toBeVisible()
})
