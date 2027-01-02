import { test, expect } from '@playwright/test'
import { start } from '../src/home/state.ts'
import { click } from './click.ts'
test.use({ hasTouch: true, viewport: { width: 360, height: 740 } })
test('buy oil, reserve, return and take two packs from storage', async ({ page }, info) => {
  await page.route('**/kitchen', (r) =>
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
          plot: 1,
          goal: 'kebun',
          balance: 2000,
          chest: 2,
        }),
      )
    const real = Date.now
    Date.now = () => real() + Number(sessionStorage.getItem('offset') ?? 0)
  }, start())
  await page.goto('/kitchen')
  const ready = () => page.waitForSelector('canvas[data-avatar=ready]')
  await ready()
  await click(page, 'warung')
  await click(page, 'buyOil')
  await expect(page.locator('#cash')).toHaveText('Rp0')
  await page.locator('nav [data-key=agenda]').tap()
  await expect(page.locator('#agenda-exit')).toContainText('Keluar tanpa jadwal')
  await expect(page.locator('[data-jump=water-title]')).toHaveCount(0)
  await page.locator('[data-jump=kitchen-title]').tap()
  await expect(page.locator('#kitchen-title')).toBeFocused()
  await expect(page.locator('#agenda-exit button')).toBeInViewport()
  await click(page, 'makeChips')
  await expect(page.locator('main')).toContainText('Disisihkan')
  await page.evaluate(() => sessionStorage.setItem('offset', '601000'))
  await page.reload()
  await ready()
  await expect(page.locator('main')).toContainText('2 bungkus masuk peti')
  await page.locator('nav [data-key=agenda]').tap()
  await expect(page.locator('#agenda-report')).toContainText('Dua bungkus disimpan di rak peti')
  await page.locator('#agenda-report button').tap()
  await page.locator('[data-key=takeChips]').scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath('chips.png') })
  await click(page, 'takeChips')
  await expect(page.locator('main')).toContainText('Keripik di tas 2')
})
