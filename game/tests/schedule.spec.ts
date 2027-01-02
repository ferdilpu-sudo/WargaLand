import { test, expect } from '@playwright/test'
import { start } from '../src/home/state.ts'
test.use({ hasTouch: true, viewport: { width: 360, height: 740 } })
test('select three dry plots and return to a partial watering report offline', async ({ page }, info) => {
  await page.route('**/watering', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.addInitScript((initial) => {
    const key = 'WargaLand.Pulang.offline.1'
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          ...initial,
          stage: 'home',
          spawn: true,
          goal: 'kebun',
          plot: 1,
          garden: Array(6).fill({ planted: Math.floor(Date.now() / 1000), watered: false }),
        }),
      )
    const real = Date.now
    Date.now = () => real() + Number(sessionStorage.getItem('offset') ?? 0)
  }, start())
  await page.goto('/watering')
  const agenda = page.locator('nav [data-key=agenda]')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await agenda.tap()
  const choices = page.locator('#watering input')
  await expect(page.getByText('Keluar tanpa jadwal')).toBeVisible()
  for (const n of [0, 2, 4]) await choices.nth(n).check()
  await expect(choices.nth(3)).toBeDisabled()
  await expect(page.locator('#watering output')).toContainText('15 menit nyata')
  await page.locator('[data-key=scheduleWater]').tap()
  const first = page.locator('[data-water-due]').first()
  await expect(first).toHaveText('Menunggu · 5 menit')
  await page.evaluate(() => sessionStorage.setItem('offset', '65000'))
  await expect(first).toHaveText('Menunggu · 4 menit')
  await page.evaluate(() => sessionStorage.setItem('offset', '305000'))
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('main')).toContainText('1 dari 3 disiram')
  await agenda.tap()
  await expect(page.locator('main')).toContainText('Petak 1 · Sudah disiram')
  await page.locator('[data-key=stopWater]').tap()
  await expect(page.locator('main')).toContainText('Petak 3 · Dibatalkan')
  await page.getByText('Petak 3 · Dibatalkan').scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('watering.png') })
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('main')).toContainText('1 dari 3 disiram')
})
