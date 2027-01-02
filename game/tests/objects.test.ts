import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fit, initial, spot } from '../src/home/plan.ts'
import { start } from '../src/home/state.ts'
import { distance, route, walkable } from '../src/home/walk.ts'
import { targets, nearest } from '../src/home/objects.ts'

test('furniture and thresholds remain accessible at plot edges', () => {
  for (let i = 0; i < 32; i++) {
    const plan = fit({ ...initial, turn: i % 4, door: i & 4 ? 2 : 1, x: i & 8 ? 12 : 0, z: i & 16 ? 16 : 0 })
    const s = { ...start(), plan, stage: 'basket' as const, spawn: true }
    const spawn = spot(plan, 0, -1)
    const room = targets(s, true)
    assert.equal(nearest(room, spawn)?.id, 'bed')
    assert.equal(room.length, 4)
    for (const item of room) {
      const path = route(plan, spawn, item.stand, true)
      assert.ok(path.length && distance(path.at(-1)!, item.stand) < 1e-8)
      assert.ok(path.every((q) => walkable(plan, q, true)))
    }
    const [entry, gate] = targets(s, false)
    const outside = route(plan, gate.stand, entry.stand, false)
    assert.ok(outside.length && distance(outside.at(-1)!, entry.stand) < 1e-8)
    assert.ok(outside.every((q) => walkable(plan, q, false)))
  }
})
test('only show basket while the first harvest is available', () => {
  const s = start()
  assert.deepEqual(targets(s, true), [])
  assert.deepEqual(targets(s, false), [])
  for (const stage of ['bed', 'choice', 'home'] as const)
    assert.deepEqual(
      targets({ ...s, stage, spawn: stage !== 'bed' }, true).map((o) => o.id),
      ['exit', 'bed', 'chest'],
    )
})
