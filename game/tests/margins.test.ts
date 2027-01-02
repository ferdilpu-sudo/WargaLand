import assert from 'node:assert/strict'
import test from 'node:test'
import { manualEstimate, marginReport } from '../src/home/margins.ts'
import { maxUnit } from '../src/home/market.ts'

test('manual sales price odd lots per pack and use the current replacement cost', () => {
  assert.deepEqual(manualEstimate(7510, 3, 4000), { fee: 1128, net: 21402, margin: { cost: 16200, profit: 5202 } })
  assert.deepEqual(manualEstimate(5684, 1, 4000), { fee: 284, net: 5400, margin: { cost: 5400, profit: 0 } })
  assert.deepEqual(manualEstimate(5684, 1, 4400), { fee: 284, net: 5400, margin: { cost: 5840, profit: -440 } })
  assert.deepEqual(manualEstimate(7510, 1), { fee: 376, net: 7134 })
})

test('manual estimates reject unsafe totals and invalid inputs', () => {
  for (const n of [NaN, 0, -1, 1.5, Infinity]) {
    assert.equal(manualEstimate(n, 1), undefined)
    assert.equal(manualEstimate(1, n), undefined)
  }
  assert.equal(manualEstimate(maxUnit, 101), undefined)
  assert.equal(manualEstimate(maxUnit + 1, 1), undefined)
})

test('margin history keeps the latest five paid packs without mutating receipts', () => {
  const history = Array.from({ length: 6 }, (_, at) => ({
    at, unit: 7500, fee: 375, cassava: 4400,
  }))
  history[0].unit = 1
  const report = marginReport(history)
  assert.deepEqual(report.rows.map(row => row.at), [5, 4, 3, 2, 1])
  assert.equal(report.net, 35625)
  assert.equal(report.profit, 8625)
  assert.equal(history[0].unit, 1)
  assert.equal(marginReport(undefined).rows.length, 0)
})

test('a gain and a loss can cancel using each recorded price and fee', () => {
  const report = marginReport([
    { at: 1, unit: 7500, fee: 375, cassava: 4400 },
    { at: 2, unit: 4500, fee: 225, cassava: 5000 },
  ])
  assert.equal(report.net, 11400)
  assert.equal(report.cost, 11400)
  assert.equal(report.profit, 0)
})
