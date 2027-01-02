import assert from 'node:assert/strict'
import test from 'node:test'
import { manualEstimate } from '../src/home/margins.ts'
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
