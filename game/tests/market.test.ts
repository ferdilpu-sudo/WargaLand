import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chips, referencePrice } from '../src/home/market.ts'
import { start } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'

test('cassava follows GDD supply, demand, period limits and empty periods', () => {
  const next = (previous: number, demand: number, supply: number) =>
    referencePrice(4000, previous, demand, supply)
  assert.equal(next(4000, 90, 30), 4400)
  assert.equal(next(4400, 90, 30), 4800)
  assert.equal(next(4000, 30, 90), 3600)
  assert.equal(next(3600, 0, 0), 3600)
  assert.equal(next(2900, 0, 90), 2800)
  assert.equal(next(5500, 90, 0), 5600)
  assert.equal(next(4000, 4, 3), 4229)
  assert.throws(() => next(4000, -1, 3))
  assert.throws(() => next(4000, 1, 0.5))
})
test('profit uses replacement value and deducts market fees once', () => {
  assert.deepEqual(chips(7500), { cost: 10000, gross: 15000, fee: 750, net: 14250, profit: 4250 })
  assert.equal(chips(7500, 4400).profit, 3450)
  assert.equal(chips(4000).profit, -2400)
  assert.equal(chips(5000, 3750).profit, 0)
  assert.equal(chips(7505).fee, 750)
  assert.deepEqual(chips(7510), { cost: 10000, gross: 15020, fee: 752, net: 14268, profit: 4268 })
  for (const n of [0, -1, NaN, 1.5, Infinity, Number.MAX_SAFE_INTEGER]) assert.throws(() => chips(n))
})
test('partial sales and inventory transfers keep distinct private totals', () => {
  const basket = { ...start(), stage: 'basket' as const, spawn: true, balance: 175 }
  const taken = apply(basket, { action: 'take' })
  const first = apply(taken, { action: 'sell', value: 2 })
  const next = apply(JSON.parse(JSON.stringify(first)), { action: 'sell', value: 1 })
  const stored = apply(next, { action: 'store', value: 3 })
  assert.equal(taken.firstHarvest, undefined)
  assert.deepEqual(first.firstHarvest, { sold: 2, income: 8000, stored: 0, feast: 0 })
  assert.deepEqual(stored.firstHarvest, { sold: 3, income: 12000, stored: 3, feast: 0 })
  assert.equal(stored.balance, 12175)
  assert.equal(stored.chest, 3)
  assert.throws(() => apply(first, { action: 'sell', value: { quantity: 1, price: 999999 } }))
  delete first.firstHarvest
  assert.deepEqual(apply(first, { action: 'sell', value: 1 }).firstHarvest, { sold: 3, income: 12000, stored: 0, feast: 0 })
})
