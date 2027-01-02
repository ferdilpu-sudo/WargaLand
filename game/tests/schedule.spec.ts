import { test, expect, type Page } from '@playwright/test'
import { start } from '../src/home/state.ts'
test.use({ hasTouch: true, viewport: { width: 360, height: 740 } })
async function loadGarden(page: Page) {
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
          chest: 2, oil: 1,
          garden: Array(6).fill({ planted: Math.floor(Date.now() / 1000), watered: false }),
        }),
      )
    const real = Date.now
    Date.now = () => real() + Number(sessionStorage.getItem('offset') ?? 0)
  }, start())
  await page.goto('/watering')
}

test('select three dry plots and return to a partial watering report offline', async ({ page }, info) => {
  await loadGarden(page)
  const agenda = page.locator('nav [data-key=agenda]')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await agenda.tap()
  const choices = page.locator('#watering input')
  await expect(page.getByText('Keluar tanpa jadwal')).toBeVisible()
  const exit = page.locator('#agenda-exit button')
  await page.locator('[data-jump=water-title]').tap()
  await expect(page.locator('#water-title')).toBeFocused()
  await choices.first().check()
  await expect(exit).toBeInViewport()
  await exit.tap()
  await agenda.tap()
  await expect(choices.first()).not.toBeChecked()
  for (const n of [0, 2, 4]) await choices.nth(n).check()
  await expect(choices.nth(3)).toBeDisabled()
  await expect(page.locator('#watering output')).toContainText('15 menit nyata')
  await page.locator('[data-key=scheduleWater]').tap()
  await expect(exit).toContainText('Jadwal tetap berjalan')
  await exit.tap()
  await agenda.tap()
  await expect(page.locator('#agenda-tools')).toContainText('Tugas tersisa · 3')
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
  await expect(page.locator('#agenda-report')).toContainText('1 disiram · 2 dibatalkan')
  await page.getByText('Petak 3 · Dibatalkan').scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('watering.png') })
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('main')).toContainText('1 dari 3 disiram')
})

test('one confirmation reserves a batch after two selected beds offline', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await loadGarden(page)
  await page.waitForSelector('canvas[data-avatar=ready]')
  const agenda = page.locator('nav [data-key=agenda]')
  await agenda.tap()
  const beds = page.locator('#watering input[type=checkbox]')
  await expect(page.locator('#follow-up option[value=list]')).toHaveCount(0)
  for (const n of [0, 1, 2]) await beds.nth(n).check()
  await page.locator('#follow-up').selectOption('cook')
  const save = page.locator('[data-key=scheduleWater]')
  await expect(save).toBeDisabled()
  await expect(page.locator('#chain-summary')).toContainText('maksimal 2 petak')
  await beds.nth(1).uncheck()
  await expect(page.locator('#chain-summary')).toContainText('Petak 1 → 3 → Olah · 20 menit nyata')
  await save.tap()
  await expect(page.locator('#agenda-tools')).toContainText('Tugas tersisa · 3')
  await page.evaluate(() => sessionStorage.setItem('offset', '1201000'))
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await agenda.tap()
  await expect(page.locator('#agenda-report')).toContainText('2 disiram')
  await expect(page.locator('#agenda-report')).toContainText('Dua bungkus disimpan di rak peti')
})
