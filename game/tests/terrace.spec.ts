import { test, expect, type Page } from '@playwright/test'

const click = async (page: Page, key: string) => {
  await page.locator(`main [data-key=${key}]`).last().click()
  await expect(page.locator('body')).not.toHaveClass(/busy/)
}
async function offline(page: Page, balance: number, extra: object = {}) {
  await page.addInitScript(
    ({ balance, extra }) => {
      // Pretend hired help has worked for a while after each reload.
      const real = Date.now
      const shift = Number(sessionStorage.getItem('shift') ?? 0)
      Date.now = () => real() + shift
      const key = 'WargaLand.Pulang.offline.1'
      if (localStorage.getItem(key)) return
      const save = { avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true }
      const plan = { x: 4, z: 5, turn: 0, door: 2, frame: 0 }
      const items = { bag: 0, chest: 2, feast: 0, balance, goal: 'teras', ...extra }
      localStorage.setItem(key, JSON.stringify({ ...save, ...items, plan }))
    },
    { balance, extra },
  )
  await page.route('**/teras', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/teras')
  await page.waitForSelector('canvas[data-avatar=ready]')
}
const fits = (page: Page) =>
  page.evaluate(() =>
    [document.querySelector('main')!, ...document.querySelectorAll('main button')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.outerHTML.slice(0, 80)),
  )

test('split the work with a builder, watch the terrace rise and open it', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await offline(page, 60000, { harjo: { closeness: 2, day: 0, points: 0, topics: ['panen-simpan'], hosted: 0, gift: 'pot' } })
  await click(page, 'terrace')
  const quote = page.locator('#quote')
  await expect(quote).toContainText('Bahan Rp50.000 + tukang Rp0. Saldo akhir Rp10.000')
  for (const name of ['Lantai', 'Tiang', 'Atap']) await page.getByLabel(name).check()
  await expect(quote).toContainText('Uangmu kurang Rp5.000. Kerjakan satu tugas sendiri')
  await expect(page.locator('[data-key=build]')).toBeDisabled()
  await page.screenshot({ path: info.outputPath('quote.png') })
  await page.getByLabel('Lantai').uncheck()
  await expect(quote).toContainText('Saldo akhir Rp0')
  await click(page, 'build')
  await expect(page.locator('#cash')).toHaveText('Rp0')
  await click(page, 'work-3-0')
  const finish = page.locator('main [data-key=finish]')
  await expect(finish).toBeDisabled()
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await click(page, 'terrace')
  await expect(finish).toBeEnabled({ timeout: 50000 })
  await click(page, 'finish')
  await expect(page.locator('.works li').nth(1)).toContainText('Dikerjakan tukang · 2 menit')
  await page.evaluate(() => sessionStorage.setItem('shift', '245000'))
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await click(page, 'terrace')
  await click(page, 'open')
  await expect(page.locator('main h1')).toHaveText('Terasmu sudah jadi')
  await click(page, 'house')
  await click(page, 'interior')
  await page.waitForTimeout(700)
  await page.screenshot({ path: info.outputPath('terrace.png') })
})

test('the quote and task list fit enlarged text on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await offline(page, 65000)
  await page.evaluate(() => (document.documentElement.dataset.text = 'largest'))
  await click(page, 'terrace')
  expect(await fits(page)).toEqual([])
  await page.getByLabel('Atap').check()
  await click(page, 'build')
  expect(await fits(page)).toEqual([])
  await click(page, 'dismiss-2')
  await expect(page.locator('#cash')).toHaveText('Rp15.000')
  await click(page, 'work-3-0')
  await click(page, 'quit')
  await expect(page.locator('.works li').first()).toContainText('Siap dikerjakan')
})
