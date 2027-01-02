import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { accountOf, link, pair, unlink } from '../src/server/devices.ts'
import { current, enter, execute } from '../src/server/store.ts'

async function join(db: D1Database, device: string) {
  const writer = randomUUID()
  const { account } = await enter(db, device, writer, 'open')
  return { account, writer }
}
async function owner(db: D1Database, device: string, plot: number) {
  const auth = await join(db, device)
  await execute(db, auth, { action: 'claim', value: plot, id: randomUUID(), version: 0 }, 'open')
  return auth
}

test('a code moves one new device to the same resident and works once', async () => {
  const { db, sqlite } = d1()
  const phone = await owner(db, 'phone', 7)
  const { code } = await pair(db, phone)
  assert.match(code, /^[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/)
  assert.ok(!JSON.stringify(sqlite.prepare('SELECT * FROM pairings').all()).includes(code.replace('-', '')))
  const fresh = await join(db, 'laptop')
  await link(db, 'laptop', fresh, ' ' + code.toLowerCase().replace('-', ' '))
  // The session opened before linking can no longer claim a second plot.
  await assert.rejects(execute(db, fresh, { action: 'claim', value: 8, id: randomUUID(), version: 0 }, 'open'))
  const laptop = await join(db, 'laptop')
  assert.equal(laptop.account, 'phone')
  assert.equal((await current(db, laptop)).plot, 7)
  await assert.rejects(current(db, phone))
  await assert.rejects(link(db, 'tablet', await join(db, 'tablet'), code), /Kode salah/)
})

test('expired, replaced and wrong codes change nothing', async () => {
  const { db, sqlite } = d1()
  const phone = await owner(db, 'phone', 7)
  const first = await pair(db, phone)
  const second = await pair(db, phone)
  const laptop = await join(db, 'laptop')
  for (const bad of [first.code, 'AAAAA-AAAAA', '', null, { code: 1 }, 'A'.repeat(500)])
    await assert.rejects(link(db, 'laptop', laptop, bad))
  sqlite.exec('UPDATE pairings SET expires=unixepoch()-1')
  await assert.rejects(link(db, 'laptop', laptop, second.code), /kedaluwarsa/)
  assert.equal(await accountOf(db, 'laptop'), 'laptop')
  assert.equal((await current(db, laptop)).plot, null)
})

test('a resident with a home is never replaced and keeps the code usable elsewhere', async () => {
  const { db } = d1()
  const { code } = await pair(db, await owner(db, 'phone', 7))
  const neighbour = await owner(db, 'neighbour', 8)
  await assert.rejects(link(db, 'neighbour', neighbour, code), /sudah punya rumah/)
  assert.equal((await current(db, neighbour)).plot, 8)
  await link(db, 'tablet', await join(db, 'tablet'), code)
  assert.equal(await accountOf(db, 'tablet'), 'phone')
})

test('only an active owner session can issue codes or remove devices', async () => {
  const { db } = d1()
  await assert.rejects(pair(db, await join(db, 'visitor')))
  const old = await owner(db, 'phone', 7)
  const active = await join(db, 'phone')
  await assert.rejects(pair(db, old))
  await assert.rejects(unlink(db, 'phone', old))
  assert.equal((await current(db, active)).plot, 7)
})

test('a linked device can remove the lost first device, which cannot return without a new code', async () => {
  const { db } = d1()
  const { code } = await pair(db, await owner(db, 'phone', 7))
  await link(db, 'laptop', await join(db, 'laptop'), code)
  const laptop = await join(db, 'laptop')
  const pending = await pair(db, laptop)
  await unlink(db, 'laptop', laptop)
  const phone = await join(db, 'phone')
  assert.notEqual(phone.account, 'phone')
  assert.equal((await current(db, phone)).plot, null)
  assert.equal((await current(db, laptop)).plot, 7)
  await assert.rejects(link(db, 'phone', phone, pending.code))
  await link(db, 'phone', phone, (await pair(db, laptop)).code)
  assert.equal((await current(db, await join(db, 'phone'))).plot, 7)
  // The first device can also remove the linked one.
  const owned = await join(db, 'phone')
  await unlink(db, 'phone', owned)
  assert.equal((await current(db, await join(db, 'laptop'))).plot, null)
  assert.equal((await current(db, owned)).plot, 7)
})
