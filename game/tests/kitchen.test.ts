import { breakEvenUnit, listingEstimate, maxUnit } from '../src/home/market.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { settleAgenda } from '../src/home/kitchen.ts'
import { enter, execute, current } from '../src/server/store.ts'
import { d1 } from './d1.ts'

const home = (): State => ({
  ...start(),
  stage: 'home',
  plot: 1,
  spawn: true,
  bag: 1,
  chest: 1,
  balance: 2000,
})
const act = (s: State, action: string, t = 100) => apply(s, { action, value: 999999 }, t)
test('fixed oil price, exclusive reservation and exact cancellation', () => {
  const s = act(home(), 'buyOil')
  assert.deepEqual([s.balance, s.oil], [0, 1])
  assert.throws(() => act(s, 'buyOil'))
  assert.throws(() => act(home(), 'makeChips'))
  assert.throws(() => act({ ...s, chest: 0 }, 'makeChips'))
  const busy = act(s, 'makeChips')
  assert.deepEqual([busy.bag, busy.chest, busy.oil], [0, 0, 0])
  for (const key of ['cook', 'makeChips', 'withdraw']) assert.throws(() => act(busy, key))
  const reset = act(busy, 'stopChips', 699)
  assert.deepEqual([reset.bag, reset.chest, reset.oil], [1, 1, 1])
  assert.throws(() => act(reset, 'stopChips'))
  assert.equal(settleAgenda(reset, 1000).chips, undefined)
})
test('water before cooking, no early result, parcel survives until claimed once', () => {
  const s = {
    ...home(),
    oil: 1,
    chips: 6,
    garden: Array.from({ length: 3 }, () => ({ planted: 50, watered: false })),
  }
  const water = (value: number[]) => apply(s, { action: 'scheduleWater', value }, 100)
  assert.throws(() => act(water([0, 1, 2]), 'makeChips'))
  const busy = act(water([0, 1]), 'makeChips')
  assert.equal(busy.batch?.due, 1300)
  assert.equal(settleAgenda(busy, 1299).parcel, undefined)
  assert.throws(() => act(busy, 'stopChips', 1300))
  assert.equal(settleAgenda(busy, 1300).parcel, 2)
  assert.throws(() => act(busy, 'claimChips', 2000))
  const done = act(act(busy, 'takeChips', 90000), 'claimChips', 90001)
  assert.deepEqual([done.chipBag, done.chips, done.parcel], [6, 2, 0])
  assert.throws(() => act(done, 'claimChips', 90002))
})
test('D1 retries, concurrent cooks and reconnect settle only one batch', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'kitchen', writer, 'open')
  const auth = { account, writer }
  sqlite
    .prepare("UPDATE residents SET state=?,plot=1,version=1,request_id='seed',command='{}' WHERE account=?")
    .run(JSON.stringify({ ...home(), version: 1 }), account)
  const oil = { id: randomUUID(), version: 1, action: 'buyOil' }
  const buy = () => execute(db, auth, oil, 'open')
  assert.deepEqual(await buy(), await buy())
  const cook = () => execute(db, auth, { id: randomUUID(), version: 2, action: 'makeChips' }, 'open')
  assert.equal((await Promise.allSettled([cook(), cook()])).filter((r) => r.status === 'fulfilled').length, 1)
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.batch.due',unixepoch()-1) WHERE plot=1")
  const next = { account, writer: randomUUID() }
  const entry = await enter(db, 'kitchen', next.writer, 'open')
  assert.equal(entry.state.chips, 2)
  assert.deepEqual(await current(db, next), entry.state)
  const saved = await execute(db, next, { id: randomUUID(), version: 3, action: 'takeChips' }, 'open')
  assert.deepEqual([saved.chipBag, saved.chips, saved.balance], [2, 0, 0])
  assert.deepEqual(await current(db, next), saved)
})

test('one watering, production and locked consignment settle in order exactly once', () => {
  const s = { ...home(), orders: 1, oil: 1, chips: 3,
    garden: [0, 1].map(() => ({ planted: 50, watered: false })) }
  const queue = (value: number[]) => apply(s, { action: 'scheduleWater', value }, 100)
  const list = (state: State, value = 7500) => apply(state, { action: 'makeAndList', value }, 101)
  assert.throws(() => list(queue([0, 1])))
  assert.throws(() => list({ ...s, orders: 0 }))
  assert.throws(() => list(s, -1))
  const plan = list(queue([0]))
  assert.equal(settleAgenda(plan, 400).garden![0]?.watered, true)
  assert.equal(settleAgenda(plan, 999).batch?.result, undefined)
  assert.equal(settleAgenda(plan, 1000).batch?.result, 'held')
  const taken = act(plan, 'takeChips', 1100)
  assert.equal(taken.chipBag, 3)
  assert.throws(() => act(taken, 'stopChips', 1101))
  assert.equal(act(taken, 'stopListing', 1101).chips, 2)
  assert.equal(settleAgenda(taken, 1299).listing, undefined)
  assert.equal(settleAgenda(taken, 1300).listing?.quantity, 2)
  assert.equal(taken.balance, s.balance)
  const returned = act(taken, 'returnChips', 1301)
  assert.equal(settleAgenda(returned, 9999).listing, undefined)
  assert.equal(returned.chipBag, 5)
  for (const chips of [0, 6]) {
    const full = { ...list(s), chips, listing: { unit: 1, ticket: 1, quantity: 1 } }
    settleAgenda(full, 2000)
    assert.equal(full.listing.unit, 1)
    assert.equal(chips ? full.parcel : full.chips, 2)
  }
})

test('automatic posting estimate rounds market fees per pack and rejects invalid units', () => {
  assert.deepEqual(listingEstimate(7510), { gross: 15020, fee: 752, net: 14268 })
  assert.deepEqual(listingEstimate(8000), { gross: 16000, fee: 800, net: 15200 })
  for (const unit of [0, -1, 1.5, NaN, Infinity, maxUnit + 1]) assert.equal(listingEstimate(unit), undefined)
})

test('agenda values homegrown cassava at the current replacement price', () => {
  assert.deepEqual(listingEstimate(7510, 4000), {
    gross: 15020, fee: 752, net: 14268, cassava: 4400, cost: 10800, profit: 3468,
    raw: 7200, processed: 12268, difference: 5068,
  })
  assert.equal(listingEstimate(7510, 4400)?.profit, 2588)
  assert.equal(listingEstimate(5684, 4000)?.profit, 0)
  assert.equal(listingEstimate(4000, 4000)?.profit, -3200)
  assert.equal(listingEstimate(1.5, 4000), undefined)
})

test('raw harvest comparison subtracts oil only when processing and rounds each sale', () => {
  for (const [unit, reference, difference] of [[4842, 4000, 0], [4000, 4000, -1600], [7510, 4400, 4348], [1, 4000, -9198]]) {
    const estimate = listingEstimate(unit, reference)
    assert.ok(estimate && estimate.cassava !== undefined)
    assert.equal(estimate.difference, difference)
  }
})

test('break-even is the lowest whole rupiah covering inputs across all market references', () => {
  assert.equal(breakEvenUnit(4000), 5684)
  for (let reference = 2800; reference <= 5600; reference++) {
    const unit = breakEvenUnit(reference)
    assert.equal(listingEstimate(unit, reference)?.profit, 0)
    assert.equal(listingEstimate(unit - 1, reference)?.profit, -2)
  }
})

test('full table and nearly full shelf: recover a partial parcel after days away and a lost reply', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'parcel', writer, 'open')
  const needs = { at: 1, fed: 70, mood: 80, energy: 90, clean: 60 }
  const state = { ...home(), needs, version: 1, chips: 5, oil: 1, orders: 1, chipBag: 1 }
  sqlite.prepare("UPDATE residents SET state=?,plot=1,version=1,request_id='seed',command='{}' WHERE account=?")
    .run(JSON.stringify(state), account)
  const auth = { account, writer }
  await execute(db, auth, { id: randomUUID(), version: 1, action: 'makeAndList', value: 7510 }, 'open')
  await execute(db, auth, { id: randomUUID(), version: 2, action: 'listChips', value: { quantity: 1, unit: 8000 } }, 'open')
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.batch.due',1,'$.batch.auto.due',301) WHERE plot=1")
  const claim = { id: randomUUID(), version: 3, action: 'claimChips' }
  await execute(db, auth, claim, 'open')
  const next = { account, writer: randomUUID() }
  const entry = await enter(db, 'parcel', next.writer, 'open')
  assert.deepEqual(await execute(db, next, claim, 'open'), entry.state)
  assert.deepEqual([entry.state.chips, entry.state.parcel, entry.state.xp?.cooking], [6, 1, 3])
  await execute(db, next, { id: randomUUID(), version: 4, action: 'takeChips' }, 'open')
  const retry = () => execute(db, next, { id: randomUUID(), version: 5, action: 'claimChips' }, 'open')
  const claims = await Promise.allSettled([retry(), retry()])
  assert.equal(claims.filter(r => r.status === 'fulfilled').length, 1)
  const saved = await current(db, next)
  assert.deepEqual([saved.chipBag, saved.chips, saved.parcel, saved.listing?.quantity], [6, 1, 0, 1])
  assert.deepEqual([saved.needs, saved.xp?.cooking, saved.balance], [needs, 3, state.balance])
  assert.deepEqual([saved.bag, saved.chest, saved.oil], [0, 0, 0])
})
