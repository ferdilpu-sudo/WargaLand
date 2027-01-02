import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { activeOrder, capacity, orderTime, settle, supply } from '../src/home/warung.ts'
import { current, enter, execute, village } from '../src/server/store.ts'

const t0 = 1_800_000_000
const home = (bag: number, extra: Partial<State> = {}): State => ({
  ...start(), stage: 'home', spawn: true, goal: 'kebun', plot: 1, bag, ...extra,
})
const act = (s: State, action: string, value: unknown = null, at = t0) => apply(s, { action, value }, at)

test('a sale pays the fixed price and opens the first order', () => {
  const s = act(home(4), 'supply', 3)
  assert.deepEqual([s.bag, s.balance, s.supplied], [1, 12000, 3])
  for (const bad of [0, 2, -1, 0.5, '1', null]) assert.throws(() => act(s, 'supply', bad))
  assert.throws(() => act(home(6), 'accept'), /Jual singkong/)
  assert.ok(act(s, 'accept').order)
  // Selling the whole first basket is enough.
  const firstHarvest = { sold: 6, stored: 0, feast: 0, income: 24000 }
  assert.ok(act(home(0, { firstHarvest }), 'accept').order)
  assert.throws(() => act({ ...home(6), stage: 'goal' }, 'supply', 1))
})

test('an order is delivered whole, once, before its deadline', () => {
  const s = act(home(6, { supplied: 1 }), 'accept')
  assert.throws(() => act(s, 'accept'))
  assert.throws(() => act({ ...s, bag: 4 }, 'deliver'), /belum cukup/)
  const done = act(s, 'deliver', null, t0 + orderTime - 1)
  assert.deepEqual([done.bag, done.balance, done.orders, done.supplied, done.order], [1, 20000, 1, 6, undefined])
  assert.throws(() => act(done, 'deliver'))
  const late = t0 + orderTime
  assert.throws(() => act(s, 'deliver', null, late), /berakhir/)
  assert.equal(activeOrder(act(s, 'accept', null, late), late)?.due, late + orderTime)
  // Cancelling costs nothing.
  const cancelled = act(s, 'release')
  assert.deepEqual([cancelled.bag, cancelled.balance, cancelled.order], [6, 0, undefined])
})

test('villagers eat one cassava a minute without losing seconds', () => {
  const shop = { stock: 12, at: t0, reserved: 0 }
  assert.deepEqual(settle(shop, t0 + 59), shop)
  assert.deepEqual(settle(settle(shop, t0 + 90), t0 + 120), { stock: 10, at: t0 + 120, reserved: 0 })
  assert.equal(settle(shop, t0 + 9999).stock, 0)
  const s = home(20)
  assert.equal(supply(shop, s, act(s, 'supply', 18), t0).stock, capacity)
  assert.throws(() => supply(shop, s, act(s, 'supply', 19), t0), /penuh/)
})

function setup() {
  const { db, sqlite } = d1()
  sqlite.exec('UPDATE warung SET stock=12,at=unixepoch()')
  return {
    db,
    sqlite,
    async resident(plot: number, bag: number) {
      const writer = randomUUID()
      const { account } = await enter(db, 'warga' + plot, writer, 'open')
      const state = home(bag, { plot, version: 1, supplied: 1 })
      sqlite
        .prepare(`UPDATE residents SET plot=?,version=1,request_id='setup',command='{}',state=? WHERE account=?`)
        .run(plot, JSON.stringify(state), account)
      sqlite.exec('UPDATE warung SET stock=12,at=unixepoch()')
      const auth = { account, writer }
      return {
        auth,
        send: async(action: string, value: unknown, version: number, id: string = randomUUID()) => {
          if(['accept','supply'].includes(action)){
            const {shop}=await village(db,account,'open')
            value={token:shop.quote!.token,quantity:value}
          }
          return execute(db, auth, { action, value, version, id }, 'open')
        },
      }
    },
  }
}

test('the shared stall never takes more than it can hold, and refuses without paying', async () => {
  const { db, sqlite, resident } = setup()
  const ayu = await resident(1, 20)
  const bimo = await resident(2, 20)
  const reserved = await ayu.send('accept', null, 1)
  assert.equal((await village(db, 'warga2', 'open')).shop.reserved, 5)
  // 12 in stock and 5 reserved leave 13.
  await assert.rejects(bimo.send('supply', 14, 1), /penuh/)
  const before = await current(db, bimo.auth)
  assert.deepEqual([before.bag, before.balance, before.version], [20, 0, 1])
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM receipts WHERE account='warga2'").get()?.n, 1)
  const id = randomUUID()
  const sold = await bimo.send('supply', 13, 1, id)
  // A repeated request returns the same receipt and adds no stock.
  assert.deepEqual(await bimo.send('supply', 13, 1, id), sold)
  await assert.rejects(bimo.send('accept', null, 2), /penuh/)
  await assert.rejects(bimo.send('supply', 1, 2), /penuh/)
  const done = await ayu.send('deliver', null, reserved.version)
  assert.equal(done.balance, 18000)
  const { shop } = await village(db, 'warga1', 'open')
  assert.deepEqual([shop.stock, shop.reserved], [30, 0])
})

test('two residents racing for the last space both get a clear answer', async () => {
  const { db, resident } = setup()
  const list = [await resident(3, 18), await resident(4, 18)]
  const results = await Promise.allSettled(list.map((r) => r.send('supply', 18, 1)))
  assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected'])
  assert.equal((await village(db, 'warga3', 'open')).shop.stock, 30)
})

test('an expired or cancelled order frees its space, and other actions leave the stall alone', async () => {
  const { db, sqlite, resident } = setup()
  const citra = await resident(5, 20)
  await citra.send('accept', null, 1)
  await citra.send('deposit', 1, 2)
  const stall = async () => (await village(db, 'warga5', 'open')).shop
  assert.deepEqual([(await stall()).stock, (await stall()).reserved], [12, 5])
  await citra.send('release', null, 3)
  assert.equal((await stall()).reserved, 0)
  await citra.send('accept', null, 4)
  sqlite.exec(`UPDATE residents SET state=json_set(state,'$.order.due',unixepoch()-1) WHERE plot=5`)
  assert.equal((await stall()).reserved, 0)
  await assert.rejects(citra.send('deliver', null, 5), /berakhir/)
  // Ten minutes later ten cassava have been eaten.
  sqlite.exec('UPDATE warung SET at=at-600')
  await citra.send('supply', 19, 5)
  assert.equal((await stall()).stock, 21)
})
