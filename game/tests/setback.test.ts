import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, issue, bounds, fit, validate, conflicts } from '../src/home/plan.ts'

test('Every indicated conflict blocks saving and the closest fix preserves design', () => {
  for (let turn = 0; turn < 4; turn++) {
    const design = { ...initial, frame: 2, door: 2, turn }
    const { w, d } = bounds(design)
    for (let x = 0; x <= 12 - w; x++)
      for (let z = 0; z <= 16 - d; z++) {
        const p = { ...design, x, z }
        const cells = conflicts(p)
        const allowed = x >= 1 && z >= 1 && x + w <= 11 && z + d <= 14
        assert.equal(!issue(p), allowed)
        assert.equal(cells.length === 0, allowed)
        if (!allowed) assert.throws(() => validate(p))
        assert.deepEqual(validate(fit(p)), {
          ...design,
          x: Math.min(11 - w, Math.max(1, x)),
          z: Math.min(14 - d, Math.max(1, z)),
        })
        assert.deepEqual(fit(p, true), p)
      }
  }
})
test('Overlapping corners are counted only once and preview stays on the plot', () => {
  const corner = fit({ ...initial, x: -30, z: 60 }, true)
  assert.deepEqual(corner, { ...initial, x: 0, z: 11 })
  assert.equal(conflicts(corner).length, 11)
  assert.match(issue(corner), /kiri.*depan/)
  assert.deepEqual(fit(corner), { ...initial, x: 1, z: 9 })
})
