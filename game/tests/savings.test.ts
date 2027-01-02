import assert from 'node:assert/strict'
import test from 'node:test'
import { harvestPlan, terraceBudgets } from '../src/home/savings.ts'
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

test('builder comparisons use remaining materials and never spend the budget', () => {
  const s = { ...start(), balance: 30000, materials: { ubin: 6, tiang: 1, panel: 0 }, bag: 1 }
  const before = structuredClone(s)
  const options = terraceBudgets(s, true, 4000)
  assert.deepEqual(options.map(o => o.total), [25000, 30000, 35000, 40000])
  assert.deepEqual(options.map(o => o.left), [5000, 0, -5000, -10000])
  assert.equal(options[1].plan, undefined)
  assert.equal(options[2].plan?.sell, 2)
  assert.equal(options[3].plan?.grow, 2)
  assert.equal(terraceBudgets(s, true)[2].plan, undefined)
  assert.deepEqual(s, before)
})

test('paid projects no longer need budget comparisons', () => {
  const terrace = { started: 1, done: false, npc: [true, false, false] }
  assert.deepEqual(terraceBudgets({ ...start(), terrace }, false), [])
})
