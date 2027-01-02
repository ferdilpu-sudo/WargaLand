import { test, expect, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'

async function settle(api: APIRequestContext, origin: string, plot: number) {
  const { writer } = await (await api.post(origin + '/api/start', { headers: { origin }, data: {} })).json()
  const headers = { origin, 'X-Writer': writer }
  const actions = ['claim', 'skip', 'spawn', 'take', 'sell', 'goal']
  const values = [plot, null, null, null, 6, 'teras']
  for (const [version, action] of actions.entries()) {
    const data = { version, action, id: randomUUID(), value: values[version] }
    const result = await api.post(origin + '/api/action', { headers, data })
    expect(result.status()).toBe(200)
  }
  return headers
}

test('accepting an invitation in Buku Warga updates both accounts', async ({ page, playwright, baseURL }) => {
  const sender = await playwright.request.newContext()
  const headers = await settle(sender, baseURL!, 7)
  await settle(page.request, baseURL!, 8)
  const data = { version: 6, action: 'friend', id: randomUUID(), value: { op: 'ask', plot: 8 } }
  expect((await sender.post(baseURL + '/api/action', { headers, data })).status()).toBe(200)
  await page.setViewportSize({ width: 320, height: 600 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-avatar=ready]')
  await page.locator('nav [data-key=agenda]').click()
  const list = page.locator('#neighbours')
  await list.locator(':scope > details > summary').click()
  await list.getByText('Melati 07 · Ajakan masuk').click()
  await list.getByRole('button', { name: 'Terima', exact: true }).click()
  await expect(list.getByText('Melati 07 · Teman')).toBeVisible()
  const snapshot = await (await sender.post(baseURL + '/api/state', { headers, data: {} })).json()
  expect(snapshot.peers).toContainEqual({ plot: 8, status: 'friend', ticket: 7 })
  await sender.dispose()
})
