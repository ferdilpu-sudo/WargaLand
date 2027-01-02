import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start } from '../src/home/state.ts'
import { outcomes } from '../src/home/harvest.ts'
import { apply } from '../src/home/transition.ts'

const basket = { ...start(), stage: 'choice' as const, bag: 6 }

test('all complete splits conserve the basket and credit only the sale once', () => {
  for (let feast = 0; feast <= 6; feast += 2) {
    for (let sell = 0; sell <= 6 - feast; sell++) {
      const store = 6 - feast - sell
      const command = { action: 'split', value: { sell, store, feast } }
      const next = apply(basket, command)
      assert.deepEqual(next.firstHarvest, { sold: sell, stored: store, feast, income: sell * 4000 })
      assert.deepEqual(
        [next.version, next.balance, next.chest, next.feast, next.bag, next.stage],
        [1, sell * 4000, store, feast, 0, 'goal'],
      )
      assert.throws(() => apply(next, command))
    }
  }
})

test('reject invalid allocations without changing the basket', () => {
  for (const value of [
    null,
    {},
    { sell: 2, store: 2, feast: 1 },
    { sell: 5, store: 0, feast: 1 },
    ...[-1, 0, 3, 2.5, '2', 7].map((sell) => ({ sell, store: 2, feast: 2 })),
  ])
    assert.throws(() => apply(basket, { action: 'split', value }))
  assert.equal(basket.bag, 6)
})

test('partial sale plus split survives subsequent withdrawals', () => {
  const partial = apply(basket, { action: 'sell', value: 2 })
  const final = apply(partial, { action: 'split', value: { sell: 1, store: 1, feast: 2 } })
  const home = apply(final, { action: 'goal', value: 'teras' })
  const moved = apply(home, { action: 'withdraw', value: 1 })
  assert.equal(moved.chest, 0)
  assert.deepEqual(moved.firstHarvest, { sold: 3, stored: 1, feast: 2, income: 12000 })
})

test('each basket choice leads to the outcome in the design table', () => {
  assert.deepEqual(outcomes({ sold: 6, stored: 0, feast: 0 }), { order: true, feasts: 0, meals: 0 })
  assert.deepEqual(outcomes({ sold: 4, stored: 0, feast: 2 }), { order: false, feasts: 1, meals: 0 })
  assert.deepEqual(outcomes({ sold: 0, stored: 6, feast: 0 }), { order: false, feasts: 0, meals: 3 })
  assert.deepEqual(outcomes({ sold: 5, stored: 1, feast: 0 }), { order: false, feasts: 0, meals: 0 })
})
