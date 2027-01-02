import { test, expect, type Page } from '@playwright/test'

const click = async (page: Page, key: string) => {
  await page.locator(`main [data-key=${key}]`).last().click()
  await expect(page.locator('body')).not.toHaveClass(/busy/)
}
async function offline(page: Page, garden?: unknown) {
  await page.addInitScript((garden) => {
    const key = 'WargaLand.Pulang.offline.1'
    if (localStorage.getItem(key)) return
    const save = { avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true }
    const plan = { x: 4, z: 5, turn: 0, door: 2, frame: 0 }
    const items = { bag: 0, chest: 6, feast: 0, balance: 0, goal: 'kebun' }
    localStorage.setItem(key, JSON.stringify({ ...save, ...items, plan, garden }))
  }, garden)
  await page.route('**/garden', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/garden')
  await page.waitForSelector('canvas[data-avatar=ready]')
}

test('online garden follows the server clock on a device with the wrong time', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.addInitScript(() => {
    const real = Date.now
    Date.now = () => real() + 5 * 3600_000
  })
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('[data-select=plot]').selectOption('16')
  for (const key of ['claim', 'skip', 'spawn', 'take', 'store']) await click(page, key)
  await page.getByRole('button', { name: 'Kebun', exact: true }).click()
  await page.locator('#choose-goal').click()
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
  await expect(page.locator('#clock')).toHaveText(/^\d\d\.\d\d · (pagi|siang|sore|malam)$/)
  await click(page, 'till')
  await expect(page.locator('main h1')).toHaveText('Kebun singkong')
  await click(page, 'plant0')
  await expect(page.locator('main')).toContainText('1 perlu air · 5 kosong')
  await click(page, 'plantAll')
  await click(page, 'waterAll')
  await expect(page.locator('main')).toContainText('6 tumbuh')
  await expect(page.locator('.beds')).toContainText(/(19|20) mnt lagi/)
  await expect(page.locator('[data-key^=harvest]')).toHaveCount(0)
  await page.waitForTimeout(400)
  await page.screenshot({ path: info.outputPath('growing.png') })
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('main')).toContainText('Kebun · 6 tumbuh')
})

test('plants ripen while the page is open and the harvest survives reload', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 640 })
  const planted = Math.floor(Date.now() / 1000) - 1200 + 25
  await offline(page, Array(6).fill({ planted, watered: true }))
  await click(page, 'garden')
  await expect(page.locator('main')).toContainText('6 tumbuh')
  await expect(page.locator('#notice')).toContainText('siap dipanen')
  await expect(page.locator('main')).toContainText('6 siap dipanen')
  await page.waitForTimeout(400)
  await page.screenshot({ path: info.outputPath('ripe.png') })
  await click(page, 'harvest2')
  await expect(page.locator('main')).toContainText('Tas 1 singkong')
  await click(page, 'harvestAll')
  await expect(page.locator('main')).toContainText('6 kosong. Tas 6 singkong')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await expect(page.locator('main')).toContainText('Kebun · 6 kosong')
})

test('the garden fits enlarged text on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await offline(page, [null, { planted: 0, watered: false }, { planted: 0, watered: true }, null, null, null])
  await page.locator('nav [data-key=bag]').click()
  await page.locator('#text-size').selectOption('largest')
  await page.locator('nav [data-key=house]').click()
  await click(page, 'garden')
  const overflow = await page.evaluate(() =>
    [document.querySelector('main')!, ...document.querySelectorAll('main button'), document.documentElement]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.outerHTML.slice(0, 80)),
  )
  expect(overflow).toEqual([])
})

for (const [period, hour] of [['pagi', 7], ['siang', 12], ['sore', 18], ['malam', 23]] as const)
  test('daylight ' + period, async ({ page }, info) => {
    await page.addInitScript((hour) => {
      const real = Date.now
      const shift = (hour * 75 - ((real() / 1000) % 1800)) * 1000
      Date.now = () => real() + shift
    }, hour)
    await offline(page, Array(6).fill({ planted: 0, watered: true }))
    await expect(page.locator('#clock')).toContainText(period)
    await page.waitForTimeout(600)
    await page.screenshot({ path: info.outputPath(period + '.png') })
  })
