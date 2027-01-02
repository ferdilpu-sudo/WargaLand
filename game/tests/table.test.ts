import { marginReport } from '../src/home/margins.ts'
import { readFileSync } from 'node:fs'
import { progress } from '../src/home/catering.ts'
import { exterior } from '../src/home/street.ts'
import { consignmentReport } from '../src/home/table.ts'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { start } from '../src/home/state.ts'
import { d1 } from './d1.ts'
import { current, enter, execute, village } from '../src/server/store.ts'

async function market() {
  const { db, sqlite } = d1()
  async function user(plot: number) {
    const writer = randomUUID()
    const { account } = await enter(db, 'warga' + plot, writer, 'open')
    const state = {
      ...start(),
      plot,
      stage: 'home',
      spawn: true,
      version: 1,
      balance: plot === 1 ? 0 : 7500,
      chipBag: plot === 1 ? 2 : 0,
      orders: plot === 1 ? 1 : 0,
    }
    sqlite
      .prepare("UPDATE residents SET state=?,plot=?,version=1,request_id='seed',command='{}' WHERE account=?")
      .run(JSON.stringify(state), plot, account)
    const auth = { account, writer }
    return {
      read: () => current(db, auth),
      act: (action: string, value: unknown, version = 1, id = randomUUID()) =>
        execute(db, auth, { action, value, version, id }, 'open'),
    }
  }
  const offers = async () => (await village(db, 'warga2', 'open')).shop.tables
  return { seller: await user(1), a: await user(2), b: await user(3), offers, db, sqlite }
}
const item = { unit: 7500, quantity: 1 }
const buy = { plot: 1, ticket: 2, unit: 7500 }
test('one last pack, one payment, fee and receipts survive retry and seller re-entry', async () => {
  const { seller, a, b, offers, db } = await market()
  await seller.act('listChips', item)
  assert.deepEqual(
    (await offers())?.map((row) => ({ ...row })),
    [{ ...buy, quantity: 1 }],
  )
  const id = randomUUID()
  const buyers = [a, b]
  const results = await Promise.allSettled(buyers.map((user) => user.act('buyChips', buy, 1, id)))
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const i = results.findIndex((r) => r.status === 'fulfilled')
  const got = await buyers[i].act('buyChips', buy, 1, id)
  assert.deepEqual([got.balance, got.chipBag, got.purchase?.fee], [0, 1, 375])
  const lost = await buyers[1 - i].read()
  assert.deepEqual([lost.balance, lost.chipBag], [7500, 0])
  const s = (await enter(db, 'warga1', randomUUID(), 'open')).state
  assert.equal(s.margins?.length, 1)
  assert.equal(s.margins?.[0].cassava, 4400)
  assert.deepEqual([s.balance, s.sale?.fee, s.listing, s.chipBag, s.version], [7125, 375, undefined, 1, 3])
  assert.deepEqual(await offers(), [])
})
test('stale ticket, withdrawal, own purchase and forged values cannot transfer chips', async () => {
  const { seller, a } = await market()
  await assert.rejects(a.act('listChips', item))
  for (const value of [
    { unit: 0, quantity: 1 },
    { unit: 3.4, quantity: 2 },
    { unit: 10, quantity: 3 },
  ])
    await assert.rejects(seller.act('listChips', value))
  await seller.act('listChips', { ...item, quantity: 2 })
  await assert.rejects(seller.act('buyChips', buy, 2))
  for (const unit of [1, 0, -1, 7501]) await assert.rejects(a.act('buyChips', { ...buy, unit }))
  await seller.act('returnChips', null, 2)
  await seller.act('listChips', { ...item, quantity: 2 }, 3)
  await assert.rejects(a.act('buyChips', buy))
  await a.act('buyChips', { ...buy, ticket: 4 })
  await assert.rejects(seller.act('returnChips', null, 4))
  const s = await seller.act('returnChips', null, 5)
  assert.deepEqual([s.chipBag, s.balance, s.listing], [1, 7125, undefined])
})
test('missing settlement migration leaves buyer and seller untouched', async () => {
  const { seller, a, sqlite } = await market()
  await seller.act('listChips', item)
  sqlite.exec('DROP TRIGGER pay_chip_seller')
  await assert.rejects(a.act('buyChips', buy))
  assert.equal((await a.read()).balance, 7500)
  assert.equal((await a.read()).chipBag, 0)
  assert.equal((await seller.read()).listing?.quantity, 1)
})

test('board publishes a due batch while seller is away and pays only on purchase', async () => {
  const { seller, a, offers, sqlite } = await market()
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.oil',1,'$.chest',2) WHERE plot=1")
  await seller.act('makeAndList', 7500)
  assert.deepEqual(await offers(), [])
  sqlite.exec(
    "UPDATE residents SET state=json_set(state,'$.batch.due',1,'$.batch.auto.due',301) WHERE plot=1",
  )
  const [offer] = (await offers())!
  assert.equal(offer.quantity, 2)
  assert.equal((await seller.read()).balance, 0)
  await a.act('buyChips', offer)
  assert.equal((await offers())![0].quantity, 1)
  assert.equal((await seller.read()).balance, 7125)
  assert.deepEqual((await seller.read()).xp, { cooking: 3, trading: 3 })
})

test('automatic sales report uses frozen replacement price and distinguishes withdrawals', async () => {
  const { seller, a, offers, sqlite } = await market()
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.oil',1,'$.chest',2) WHERE plot=1")
  const plan = await seller.act('makeAndList', 7499)
  const cost = plan.batch!.auto!.cassava! + 1000
  sqlite.exec("UPDATE cassava_market SET reference=5000")
  assert.equal(cost, 5400)
  sqlite.exec(
    "UPDATE residents SET state=json_set(state,'$.batch.due',1,'$.batch.auto.due',301) WHERE plot=1",
  )
  const [offer] = (await offers())!
  assert.equal(consignmentReport(await seller.read())?.sold, 0)
  await a.act('buyChips', offer)
  const sale = await seller.read()
  assert.equal(sale.margins?.[0].cassava, 4400)
  assert.deepEqual(consignmentReport(sale), {
    sold: 1,
    remaining: 1,
    returned: 0,
    gross: 7499,
    fee: 375,
    net: 7124,
    cost,
    profit: 1724,
  })
  const withdrawn = await seller.act('returnChips', null, sale.version)
  const manual = await seller.act('listChips', item, withdrawn.version)
  assert.equal(consignmentReport(manual)?.returned, 1)
  assert.equal(consignmentReport(manual)?.profit, 1724)
})

test('five fulfilled orders unlock one permanent stall, shared inventory and private street status', async () => {
  const { seller, a, offers, sqlite } = await market()
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.orders',4) WHERE plot=1")
  await assert.rejects(seller.act('installStall', { orders: 5 }))
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.orders',5) WHERE plot=1")
  const home = await seller.act('installStall', null)
  assert.equal(exterior(home)?.chips, 'closed')
  await assert.rejects(seller.act('installStall', null, home.version))
  const stocked = await seller.act('listChips', item, home.version)
  assert.deepEqual(exterior(stocked), { ...exterior(home), chips: 'open' })
  assert.equal('balance' in exterior(stocked)!, false)
  const [offer] = (await offers())!
  assert.equal(offer.homeStall, true)
  await a.act('buyChips', offer)
  const sold = await seller.read()
  assert.equal(sold.balance, 7125)
  assert.equal(exterior(sold)?.chips, 'closed')
  const refill = await seller.act('listChips', item, sold.version)
  const back = await seller.act('returnChips', null, refill.version)
  assert.equal(back.chipBag, 1)
  assert.equal(exterior(back)?.chips, 'closed')
})

test('kitchen and paid sales combine with garden orders, retries and repeat customers do not double count', async () => {
  const { seller, a, b, offers, sqlite } = await market()
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.orders',2,'$.chipBag',5) WHERE plot=1")
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.balance',15000) WHERE plot=2")
  const accepted = await seller.act('acceptKitchen', { payout: 999999 })
  assert.equal(progress(accepted), 2)
  assert.equal(accepted.xp, undefined)
  const id = randomUUID()
  const paid = await seller.act('deliverKitchen', null, 2, id)
  assert.deepEqual([paid.chipBag, paid.balance, paid.kitchenOrders, progress(paid)], [3, 15000, 1, 3])
  assert.deepEqual(await seller.act('deliverKitchen', null, 2, id), paid)
  await assert.rejects(seller.act('deliverKitchen', null, 3))
  await seller.act('listChips', { unit: 7500, quantity: 3 }, 3)
  const [offer] = (await offers())!
  await a.act('buyChips', offer)
  await a.act('buyChips', offer, 2)
  assert.equal(progress(await seller.read()), 4)
  assert.equal((await seller.read()).xp?.trading, 20)
  await assert.rejects(seller.act('installStall', null, 6))
  await b.act('buyChips', offer)
  assert.equal(progress(await seller.read()), 5)
  assert.equal((await seller.read()).xp?.trading, 30)
  assert.equal((await seller.act('installStall', null, 7)).homeStall, true)
})

test('last funded kitchen slot is exclusive, released on cancellation or expiry and consumed on delivery', async () => {
  const { seller, a, b, sqlite } = await market()
  for (let i = 1; i <= 4; i++)
    sqlite.prepare("INSERT INTO kitchen_deliveries VALUES ('warga3',?,unixepoch(),15000)").run(i)
  const results = await Promise.allSettled([a.act('acceptKitchen', null), b.act('acceptKitchen', null)])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const winner = results[0].status === 'fulfilled' ? a : b
  await assert.rejects(winner.act('deliverKitchen', null, 2))
  await winner.act('releaseKitchen', null, 2)
  await seller.act('acceptKitchen', null)
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.kitchenOrder.due',unixepoch()-1) WHERE plot=1")
  await assert.rejects(seller.act('deliverKitchen', null, 2))
  await seller.act('acceptKitchen', null, 2)
  await seller.act('deliverKitchen', null, 3)
  await assert.rejects(seller.act('acceptKitchen', null, 4))
  sqlite.exec('UPDATE kitchen_deliveries SET paid_at=unixepoch()-1800')
  await seller.act('acceptKitchen', null, 4)
  await seller.act('releaseKitchen', null, 5)
  sqlite.exec('DROP TRIGGER settle_kitchen')
  await assert.rejects(seller.act('acceptKitchen', null, 6))
})

test('0009 restores historical chip buyers without issuing money or another receipt', () => {
  const { sqlite } = d1(8)
  const before = { ...start(), plot: 1, orders: 3, balance: 28000 }
  sqlite
    .prepare("INSERT INTO residents(account,writer,plot,state) VALUES ('s','w',1,?)")
    .run(JSON.stringify(before))
  for (const [i, plot] of [2, 2, 3].entries())
    sqlite
      .prepare("INSERT INTO receipts(account,request_id,command,result) VALUES ('s',?,?,?)")
      .run('sale-' + plot + '-' + i, JSON.stringify([i, 'chipSale', plot]), JSON.stringify(before))
  sqlite.exec(readFileSync('migrations/0009_kitchen_orders.sql', 'utf8'))
  const row = sqlite.prepare("SELECT state FROM residents WHERE account='s'").get()!
  const after = JSON.parse(String(row.state))
  assert.deepEqual(after, { ...before, chipCustomers: { p2: 1, p3: 1 } })
  assert.equal(progress(after), 5)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM receipts').get()!.n, 3)
})

test('switching a private business goal keeps reservations, sales and house progress', async () => {
  const { seller } = await market()
  await assert.rejects(seller.act('focus', 'homeStall'))
  const goal = await seller.act('focus', 'kitchen')
  const order = await seller.act('acceptKitchen', null, goal.version)
  const change = await seller.act('focus', 'stall', order.version)
  assert.deepEqual(change.kitchenOrder, order.kitchenOrder)
  assert.deepEqual(exterior(change), exterior(goal))
  const paid = await seller.act('deliverKitchen', null, change.version)
  const back = await seller.act('focus', 'kitchen', paid.version)
  assert.equal((await seller.read()).interest, 'kitchen')
  const clear = await seller.act('focus', null, back.version)
  assert.equal(clear.interest, undefined)
  assert.equal(clear.kitchenOrders, 1)
  assert.equal(progress(clear), 2)
  assert.equal(clear.balance, paid.balance)
})

test('only five paid packs remain, in order, at their own replacement prices', async () => {
  const { seller, a, sqlite } = await market()
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.chipBag',6) WHERE plot=1")
  await seller.act('listChips', { unit: 1000, quantity: 6 })
  for (let i = 0; i < 6; i++) {
    sqlite.prepare('UPDATE cassava_market SET reference=?').run(4000 + i * 100)
    await a.act('buyChips', { ...buy, unit: 1000 }, i + 1)
  }
  const state = await seller.read()
  assert.deepEqual(state.margins?.map(m => m.cassava), [4510, 4620, 4730, 4840, 4950])
  const report = marginReport(state.margins)
  assert.equal(report.gross, 5000)
  assert.equal(report.fees, 250)
  assert.equal(report.cost, 28650)
  assert.equal(report.profit, -23900)
  assert.equal(state.balance, 5700)
  assert.equal(state.xp?.trading, 10)
  assert.equal((await a.read()).margins, undefined)
})

test('two buyers race for the final scheduled pack while seller is away, then replay both requests', async () => {
  const { db, seller, a, b, offers, sqlite } = await market()
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.oil',1,'$.chest',2) WHERE plot=1")
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.balance',15000) WHERE plot=2")
  await seller.act('makeAndList', 7500)
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.batch.due',1,'$.batch.auto.due',301) WHERE plot=1")
  const [offer] = (await offers())!
  const firstId = randomUUID()
  const first = await a.act('buyChips', offer, 1, firstId)
  const finalId = randomUUID()
  const race = [() => a.act('buyChips', offer, 2, finalId), () => b.act('buyChips', offer, 1, finalId)]
  const results = await Promise.allSettled(race.map(buyOne => buyOne()))
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  const winner = results.findIndex(r => r.status === 'fulfilled')
  assert.deepEqual(await a.act('buyChips', offer, 1, firstId), first)
  await race[winner]()
  await assert.rejects(race[1 - winner]())
  const buyers = await Promise.all([a.read(), b.read()])
  assert.equal(buyers[0].balance + buyers[1].balance, 7500)
  assert.equal(buyers[0].chipBag! + buyers[1].chipBag!, 2)
  const saved = (await enter(db, 'warga1', randomUUID(), 'open')).state
  assert.deepEqual([saved.balance, saved.margins?.length, saved.xp?.cooking], [14250, 2, 3])
  assert.equal(consignmentReport(saved)?.profit, 3450)
  assert.deepEqual(await offers(), [])
})
