import { test, expect } from '@playwright/test'

test('approach furniture and confirm each action separately after returning home', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.route('**/guide', (r) =>
    r.fulfill({ path: 'offline/WargaLand-Pulang.html', contentType: 'text/html' }),
  )
  await page.goto('/guide')
  await page.waitForSelector('canvas[data-avatar=ready]')
  const click = (key: string) => page.locator('main [data-key=' + key + ']').click()
  const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('WargaLand.Pulang.offline.1')!))
  const approach = async (name: string, heading: string) => {
    const before = await progress()
    await page.getByRole('button', { name: 'Dekati ' + name }).press('Enter')
    await expect(page.locator('main h1')).toHaveText(heading)
    expect(await progress()).toEqual(before)
  }
  for (const key of ['claim', 'rotate', 'skip']) await click(key)
  await approach('kasur', 'Kasur')
  await click('spawn')
  await page.reload()
  await page.waitForSelector('canvas[data-avatar=ready]')
  await approach('keranjang', 'Keranjang panen')
  await click('take')
  await expect(page.locator('main h1')).toContainText('6 singkong')
  await approach('peti', 'Tas & peti')
  await click('store')
  await expect(page.locator('main h1')).toHaveText('Rencana berikutnya')
  expect(await progress()).toMatchObject({ spawn: true, bag: 0, chest: 6 })
  await expect(page.locator('[data-key=approach]')).toHaveCount(0)
})
