import { test, expect } from '@playwright/test'

test.use({ hasTouch: true, viewport: { width: 1024, height: 600 } })
test('place stakes and panels on the lot, resume partial work and finish by keyboard', async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('[data-select=plot]').selectOption('24')
  const panel = page.locator('main')
  const click = (key: string) => panel.locator('[data-key=' + key + ']').click()
  for (const key of ['claim', 'review', 'confirm']) await click(key)
  await expect(panel).toContainText('Patok 0/4')
  // Default plan and camera. The first corner is at (-2, 1) and front midpoint at (0, 1).
  await page.touchscreen.tap(602, 320)
  await expect(panel).toContainText('Patok 1/4')
  await page.touchscreen.tap(602, 320)
  await expect(page.locator('#notice')).toContainText('Ketuk tanda kuning')
  await page.reload()
  await expect(panel).toContainText('Patok 1/4')
  for (let n = 2; n <= 4; n++) {
    await click('placeOne')
    await expect(panel).toContainText(n === 4 ? 'Panel 0/4' : 'Patok ' + n + '/4')
  }
  await page.touchscreen.tap(658, 344)
  await expect(panel).toContainText('Panel 1/4')
  await page.reload()
  await expect(panel).toContainText('Panel 1/4')
  for (let n = 2; n <= 4; n++) {
    await page.getByRole('button', { name: 'Pasang satu panel' }).press('Enter')
    await expect(panel).toContainText(n === 4 ? 'Pasang atap' : 'Panel ' + n + '/4')
  }
  await expect(page.locator('#cash')).toHaveText('Rp0')
})
