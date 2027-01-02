import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, spot } from '../src/home/plan.ts'
import { route, walkable, distance } from '../src/home/walk.ts'

test('a path around a house keeps intermediate positions off the walls', () => {
  const start = { x: 0.07, z: 7.83 },
    goal = { x: -0.04, z: -6 }
  for (let turn = 0; turn < 4; turn++) {
    const plan = { ...initial, turn }
    const points = route(plan, start, goal, false)
    assert.ok(points.length)
    let from = start
    for (const to of points) {
      for (let i = 1; i <= 10; i++)
        assert.ok(
          walkable(
            plan,
            { x: from.x + ((to.x - from.x) * i) / 10, z: from.z + ((to.z - from.z) * i) / 10 },
            false,
          ),
        )
      from = to
    }
    assert.ok(distance(from, goal) < 0.36)
  }
})
test('invalid targets near the fence and inside a closed house do not snap to valid neighbors', () => {
  const start = { x: 0, z: 8 }
  for (const q of [{ x: 5.6, z: 6 }, spot(initial, 2.13, 0), start])
    assert.deepEqual(route(initial, start, q, false), [])
})

test('open ground uses the direct distance with half-metre markers', () => {
  const start = { x: 0, z: 8 },
    goal = { x: 3, z: 4 }
  const path = route(initial, start, goal, false)
  assert.equal(path.length, 10)
  assert.deepEqual(path.at(-1), goal)
  assert.ok(Math.abs(path.reduce((sum, q, i) => sum + distance(path[i - 1] ?? start, q), 0) - 5) < 0.001)
})
