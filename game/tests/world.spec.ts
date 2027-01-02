import { test, expect, type Page } from '@playwright/test'

test.use({ viewport: { width: 390, height: 760 }, hasTouch: true })

async function open(page: Page) {
  await page.addInitScript(() => {
    const key = 'WargaLand.Pulang.offline.1'
    if (localStorage.getItem(key)) return
    const real = Math.floor(Date.now() / 1000)
    const save = { avatar: 'female', version: 9, plot: 3, stage: 'home', ridge: 0, paint: 0, spawn: true }
    const plan = { x: 4, z: 5, turn: 0, door: 2, frame: 0 }
    const garden = Array(6).fill({ planted: 0, watered: true })
    const needs = { fed: 80, energy: 80, clean: 42, mood: 80, at: real }
    const items = { bag: 0, chest: 0, feast: 0, balance: 0, goal: 'kebun', garden, needs }
    localStorage.setItem(key, JSON.stringify({ ...save, ...items, plan }))
  })
  await page.route('**/world', (r) => r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }))
  await page.goto('/world')
  await page.waitForSelector('canvas[data-avatar=ready]')
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('WargaLand.Pulang.offline.1')!))
const still = async (page: Page) => {
  await page.waitForTimeout(700)
  await expect(page.locator('canvas')).toHaveAttribute('data-motion', 'idle')
  await page.waitForTimeout(1500)
}
// Touch the scenery itself, just under the name of a place.
async function touch(page: Page, place: string, below: number) {
  const box = (await page.locator(`#markers [data-key=go-${place}]`).boundingBox())!
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height + below)
}

test('leave home, harvest, sell and wash by touching the village', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await open(page)
  await touch(page, 'exit', 14)
  await expect(page.locator('#markers [data-key=go-warung], #markers [data-key=go-enter]').first()).toBeAttached()
  await still(page)

  // A plant is harvested where it grows, and no panel opens.
  await touch(page, 'garden', 20)
  await expect.poll(async () => (await saved(page)).bag).toBe(1)
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
  await page.screenshot({ path: info.outputPath('harvest.png') })

  // The garden is still suggested, so the list of places leads to the stall.
  await page.locator('main .places summary').click()
  await page.locator('main [data-key=warung]').click()
  await expect(page.locator('main h1')).toHaveText('Warung Bu Sari')
  await expect(page.locator('canvas')).toHaveAttribute('data-neighbours', 'ready')
  await page.locator('main [data-key=supply]').click()
  await expect(page.locator('#cash')).toHaveText('Rp4.000')
  await page.locator('main [data-key=house]').click()
  await still(page)
  await page.screenshot({ path: info.outputPath('street.png') })

  // The well stands to the right of the stall.
  await page.touchscreen.tap(340, 335)
  await expect.poll(async () => (await saved(page)).needs.clean).toBeGreaterThan(95)
  await expect(page.locator('main h1')).toHaveText('Rumahmu siap')
  await still(page)
  // Buildings are selectable anywhere on their walls and roof.
  await touch(page, 'warung', 25)
  await expect(page.locator('main h1')).toHaveText('Warung Bu Sari')
  expect(errors).toEqual([])
})

test('a walk can be redirected, and indoor work brings the player home', async ({ page }) => {
  await open(page)
  await touch(page, 'exit', -20)
  await expect(page.locator('#markers [data-key=go-enter]')).toBeAttached()
  await page.locator('main .places summary').click()
  await page.locator('main [data-key=harjo]').click()
  await page.waitForTimeout(1500)
  // Changing your mind cancels the first trip.
  await page.locator('main [data-key=help]').or(page.locator('main [data-key=warung]')).first().click()
  await expect(page.locator('main h1')).toHaveText('Warung Bu Sari')
  await page.locator('main [data-key=house]').click()
  await page.locator('main [data-key=needs]').click()
  await page.locator('main [data-key=rest]').click()
  await expect.poll(async () => (await saved(page)).resting).toBeGreaterThan(0)
  await expect(page.locator('main [data-key=wake]')).toHaveText(/Beristirahat/)
  // The player is inside again.
  await page.locator('main [data-key=house]').click()
  await expect(page.locator('#markers [data-key=go-exit]')).toBeAttached()
})
