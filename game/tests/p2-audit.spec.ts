import { expect, test } from '@playwright/test'
import { start } from '../src/home/state.ts'

// Replay a settled snapshot in the portable viewer. D1 settlement is tested in table.test.ts.
test('reopening a paid pack shows paid and withdrawn quantities without a duplicate receipt', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(initial => {
    const unit = Number(location.search.slice(1))
    const order = { ticket: 2, unit, cassava: 4400 }
    const state = {
      ...initial, plot: 1, stage: 'home', spawn: true, goal: 'kebun', version: 4,
      batch: { fromChest: 2, due: 1, result: 'listed', auto: { unit, cassava: 4400, due: 301 } },
      lastConsignment: { ...order, returned: 1 }, chipBag: 1,
      balance: unit - Math.round(unit / 20),
    }
    localStorage.setItem('WargaLand.Pulang.offline.1', JSON.stringify(state))
  }, start())
  await page.route('**/audit*', route =>
    route.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }))
  for (const [unit, net] of [[7500, 'Rp7.125'], [5684, 'Rp5.400'], [4000, 'Rp3.800']] as const) {
    await page.goto('/audit?' + unit)
    await page.waitForSelector('canvas[data-avatar=ready]')
    await page.locator('nav [data-key=agenda]').click()
    const report = page.locator('#agenda-report')
    await expect(report).toContainText('Terjual 1/2 · Ditarik 1 · Masuk ' + net)
    await expect(report).not.toContainText(/Laba|Rugi|Modal|Impas/i)
    const profit = page.locator('.profit')
    await profit.locator('summary').click()
    await expect(profit).toContainText(unit === 7500 ? 'Laba Rp1.725' : unit === 5684 ? 'Impas' : 'Rugi Rp1.600')
    expect(await profit.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    await expect(page.locator('#chip-report')).toHaveCount(0)
    await expect(page.locator('#cash')).toHaveText(net)
    expect(await report.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  }
})
