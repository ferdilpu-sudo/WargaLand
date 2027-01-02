import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bounds, issue, type Plan } from '../src/home/plan.ts'
import { blocksPaving, garden, overlaps, terrace, type Area } from '../src/home/yard.ts'

function* plans(): Generator<Plan> {
  for (let turn = 0; turn < 4; turn++)
    for (const door of [1, 2])
      for (let x = 0; x < 12; x++)
        for (let z = 0; z < 16; z++) {
          const plan = { x, z, turn, door, frame: 0 }
          if (!issue(plan)) yield plan
        }
}
const inside = ({ x, z, w, d }: Area) =>
  [x, z].every(Number.isInteger) && w * d === 6 && x >= 1 && z >= 1 && x + w <= 11 && z + d <= 14

test('every legal house leaves separate terrace and garden sites without closing the path', () => {
  let count = 0
  for (const plan of plans()) {
    const label = JSON.stringify(plan)
    const { w, d } = bounds(plan)
    const house = { x: plan.x, z: plan.z, w, d }
    const deck = terrace(plan)
    const beds = garden(plan)
    for (const area of [deck, beds]) {
      assert.ok(inside(area), label)
      assert.ok(!overlaps(area, house), label)
    }
    assert.ok(!overlaps(deck, beds), label)
    assert.ok(!blocksPaving(plan, beds), label)
    // Only a terrace in front of the door may carry the path across its floor.
    assert.ok(deck.front || !blocksPaving(plan, deck), label)
    // The terrace shares a wall with the house.
    assert.ok(overlaps(deck, { x: house.x - 0.5, z: house.z, w: w + 1, d }) || overlaps(deck, { x: house.x, z: house.z - 0.5, w, d: d + 1 }), label)
    count++
  }
  assert.ok(count > 400)
})

test('the default terrace sits in front of the door', () => {
  assert.deepEqual(terrace({ x: 4, z: 4, turn: 0, door: 1, frame: 0 }), { x: 4, z: 9, w: 3, d: 2, front: true })
})
