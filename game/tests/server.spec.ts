import WebSocket from 'ws'
import { once } from 'node:events'
import { test, expect, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
async function login(api: APIRequestContext) {
  const origin = 'http://127.0.0.1:8794'
  async function post(name: string, data: unknown = {}, writer = '') {
    return api.post(origin + '/api/' + name, { data, headers: { Origin: origin, 'X-Writer': writer } })
  }
  const { writer } = await (await post('start')).json()
  return {
    writer,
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

test('room enforces spawn, same origin, exclusive session and private state', async ({ request }) => {
  const origin = 'http://127.0.0.1:8794'
  const user = await login(request)
  const cookie = (await request.storageState()).cookies.find((c) => c.name === 'pulang')!
  const join = (writer: string, source = origin) =>
    new WebSocket('ws://127.0.0.1:8794/api/room', ['pulang', writer], {
      origin: source,
      headers: { Cookie: 'pulang=' + cookie.value },
    })
  await expect(once(join(user.writer), 'open')).rejects.toThrow('403')
  for (const [i, a] of ['claim', 'skip', 'spawn', 'take', 'sell'].entries()) {
    expect((await user.act(a, i === 0 ? 14 : i === 4 ? 2 : null, i)).ok()).toBeTruthy()
  }
  await expect(once(join(user.writer, 'https://example.org'), 'open')).rejects.toThrow('403')
  const ws = join(user.writer)
  const [msg] = await once(ws, 'message')
  const welcome = JSON.parse(msg.toString())
  expect(welcome.self).toBe(14)
  for (const home of welcome.homes) expect(Object.keys(home).sort()).toEqual(['id', 'paint', 'plan', 'ridge'])
  ws.send('1,1')
  const [frame] = await once(ws, 'message')
  expect(JSON.parse(frame.toString()).players).toEqual([[14, expect.any(Number), 1, 0]])
  const closed = once(ws, 'close')
  const next = await login(request)
  expect((await closed)[0]).toBe(4001)
  await expect(once(join(user.writer), 'open')).rejects.toThrow('409')
  const current = join(next.writer)
  await once(current, 'open')
  current.send('1,100')
  await once(current, 'close')
  expect((await (await next.read()).json()).state).toMatchObject({ bag: 4, balance: 8000 })
})
