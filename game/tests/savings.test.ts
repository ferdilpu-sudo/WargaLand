import assert from 'node:assert/strict'
import test from 'node:test'
import { harvestPlan } from '../src/home/savings.ts'
import { start } from '../src/home/state.ts'

test('plan rounds up whole cassava and garden rounds after loose stock', () => {
  const s = { ...start(), bag: 2, chest: 5, balance: 1 }
  assert.deepEqual(harvestPlan(s, 50000, true, 4000),
    { unit: 3600, sell: 14, stock: 7, grow: 7, beds: 6, rounds: 2 })
  assert.equal(harvestPlan(s, 50000, false, 4000)?.rounds, 1)
  assert.equal(harvestPlan(s, 50000, true), undefined)
  assert.equal(s.chest, 5)
})

test('use actual bed count and stop planning when stock or balance covers the gap', () => {
  const s = { ...start(), garden: [null, null], chest: 1 }
  assert.equal(harvestPlan(s, 12001, false)?.rounds, 2)
  assert.equal(harvestPlan(s, 4000, false)?.grow, 0)
  assert.equal(harvestPlan(s, 0, false)?.sell, 0)
})
