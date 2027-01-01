import { test, expect, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
async function login(api: APIRequestContext) {
  const origin = 'http://127.0.0.1:8794'
  async function post(name: string, data: unknown = {}, writer = '') {
    return api.post(origin + '/api/' + name, { data, headers: { Origin: origin, 'X-Writer': writer } })
  }
  const { writer } = await (await post('start')).json()
  return {
    act: (action: string, value: unknown, version: number, id = randomUUID()) =>
      post('action', { action, value, version, id }, writer),
    read: () => post('state', {}, writer),
  }
}
test('racing claims, replay, privacy, exclusive writer and reconnect', async ({ playwright }) => {
  const api = await playwright.request.newContext(),
    api2 = await playwright.request.newContext()
  const players = await Promise.all([login(api), login(api2)])
  const id = randomUUID()
  expect((await players[0].act('avatar', 'kids', 0)).status()).toBe(409)
  const results = await Promise.all(players.map((p) => p.act('claim', 30, 0, id)))
  expect(results.map((r) => r.status()).sort()).toEqual([200, 409])
  const win = results[0].ok() ? 0 : 1
  const owner = players[win],
    other = players[1 - win]
  expect(await (await owner.act('claim', 30, 0, id)).json()).toEqual(await results[win].json())
  expect((await owner.act('claim', 29, 0, id)).status()).toBe(409)
  expect((await other.act('skip', null, 1)).status()).toBe(409)
  expect((await owner.act('edit', { x: 9, z: 4, door: 1, turn: 0, frame: 0 }, 1)).status()).toBe(409)
  for (const [index, key] of ['skip', 'spawn', 'take'].entries())
    expect((await owner.act(key, null, index + 1)).ok()).toBeTruthy()
  const sale = randomUUID()
  const payments = await Promise.all([owner.act('sell', 4, 4, sale), owner.act('sell', 4, 4, sale)])
  for (const r of payments) expect(await r.json()).toMatchObject({ balance: 16000, bag: 2 })
  expect((await owner.act('sell', -1, 5)).status()).toBe(409)
  const races = await Promise.all([owner.act('store', 2, 5), owner.act('store', 2, 5)])
  expect(races.map((r) => r.status()).sort()).toEqual([200, 409])
  const snapshot = await (await other.read()).json()
  expect(snapshot.state).toMatchObject({ balance: 0, plot: null, chest: 0 })
  expect(snapshot.occupied).toContain(30)
  const next = await login(win ? api2 : api)
  expect((await owner.read()).status()).toBe(409)
  expect((await (await next.read()).json()).state).toMatchObject({
    plot: 30,
    balance: 16000,
    chest: 2,
    version: 6,
  })
  await api.dispose()
  await api2.dispose()
})
