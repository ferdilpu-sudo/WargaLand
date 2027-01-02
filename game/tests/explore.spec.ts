import { test, expect } from '@playwright/test'
import { click } from './click.ts'

test('first arrival enters the private album and survives a return visit', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('[data-select=plot]').selectOption('11')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'sell']) await click(page, key)
  await page.getByRole('button', { name: 'Kebun', exact: true }).click()
  await page.locator('#choose-goal').click()
  for (let i = 0; i < 2; i++) {
    await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
    await click(page, 'warung')
    await expect(page.locator('main h1')).toHaveText('Warung Bu Sari')
    await page.locator('nav [data-key=agenda]').click()
    await expect(page.locator('#skills .skill').filter({ hasText: 'Menjelajah' })).toContainText('10 XP')
    await expect(page.locator('#album summary')).toContainText('1/7 lokasi')
    await page.locator('#album summary').click()
    await expect(page.locator('#album li')).toContainText('Warung Bu Sari')
    await page.reload()
    await page.waitForSelector('canvas[data-avatar=ready]')
  }
})
