import { test, expect, type Page } from '@playwright/test'
import { setTimeout as wait } from 'node:timers/promises'

async function play(page: Page) {
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  const click = async (key: string) => {
    await page
      .locator('[data-key=' + key + ']')
      .last()
      .click()
    await expect(page.locator('body')).not.toHaveClass(/busy/)
  }
  for (const key of ['claim', 'skip', 'spawn', 'take']) await click(key)
  return click
}
test('lost sale acknowledgement under 150 ms delay replays one receipt', async ({ page }) => {
  const click = await play(page)
  const requests: string[] = []
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/action', async (route) => {
    const command = route.request().postDataJSON()
    if (command.action !== 'sell') return route.continue()
    requests.push(command.id)
    const response = await route.fetch()
    expect(response.ok()).toBeTruthy()
    await wait(150)
    if (requests.length === 1) return route.abort('connectionreset')
    await pending
    await route.fulfill({ response })
  })
  const sale = click('four')
  try {
    await expect.poll(() => requests.length).toBe(2)
    expect(requests[1]).toBe(requests[0])
    await expect(page.locator('#cash')).toHaveText('Rp0')
  } finally {
    release()
  }
  await sale
  await expect(page.locator('#cash')).toHaveText('Rp16.000')
  await page.reload()
  await expect(page.locator('main h1')).toHaveText('2 singkong di tas')
  await click('agenda')
  await expect(page.locator('.business > strong')).toHaveText('4 singkong · Rp16.000')
  await expect(page.locator('#cash')).toHaveText('Rp16.000')
})

test('15 seconds offline clears movement and rejoins exactly once', async ({ page, context }) => {
  const click = await play(page)
  const directions: string[] = []
  let connections = 0
  page.on('websocket', (ws) => {
    connections++
    ws.on('framesent', ({ payload }) => directions.push(String(payload).split(',')[1]))
  })
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  const network = (offline: boolean) =>
    cdp.send('Network.emulateNetworkConditions', {
      offline,
      latency: 150,
      downloadThroughput: -1,
      uploadThroughput: -1,
    })
  await click('four')
  await click('map')
  await page.waitForSelector('canvas[data-atlas=ready]')
  await network(false)
  await click('live')
  await expect(page.locator('#population')).toContainText('1 aktif')
  await click('east')
  await expect.poll(() => directions.at(-1)).toBe('1')
  await network(true)
  await expect(page.locator('#population')).toContainText('Koneksi terputus')
  await expect(page.locator('canvas')).not.toHaveAttribute('data-online', '1')
  directions.length = 0
  await wait(15000)
  expect(connections).toBe(1)
  expect(directions).toEqual([])
  await network(false)
  await expect(page.locator('#population')).toContainText('1 aktif')
  await expect.poll(() => directions.length).toBeGreaterThan(1)
  expect(directions.every((d) => d === '0')).toBeTruthy()
  expect(connections).toBe(2)
  await page.getByRole('button', { name: 'Keluar' }).click()
  await expect(page.locator('canvas')).not.toHaveAttribute('data-online', '1')
  await page.reload()
  await expect(page.locator('main h1')).toHaveText('2 singkong di tas')
  await click('agenda')
  await expect(page.locator('.business > strong')).toHaveText('4 singkong · Rp16.000')
  await expect(page.locator('#cash')).toHaveText('Rp16.000')
})
