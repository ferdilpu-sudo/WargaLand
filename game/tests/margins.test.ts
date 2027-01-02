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

test('the GDD example explains the difference between payment and profit for sold stock', async () => {
  const { profitDetails } = await import('../src/ui/profit.ts')
  const pack = { unit: 7500, fee: 375, cassava: 4000, at: 0 }
  const card = profitDetails(marginReport([pack, pack]), 2)
  assert.match(card, /Rp15.000 − biaya pasar Rp750 = masuk Rp14.250/)
  assert.match(card, /Singkong Rp8.000 \+ minyak Rp2.000/)
  assert.match(card, /Laba Rp4.250/)
  assert.equal(profitDetails(marginReport([]), 0), '')
})
