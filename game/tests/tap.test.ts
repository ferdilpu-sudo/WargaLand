import test from 'node:test'
import assert from 'node:assert/strict'
import { tapGesture } from '../src/view/tap.ts'

const primary = { pointerId: 1, button: 0, isPrimary: true, clientX: 125, clientY: 280 }
test('small touch drift passes once, large drag stays cancelled even on return', () => {
  const t = tapGesture()
  t.begin(primary)
  assert.ok(t.finish({ ...primary, clientX: 130 }))
  assert.equal(t.finish(primary), false)
  t.begin(primary)
  t.move({ ...primary, clientY: 330 })
  assert.equal(t.finish(primary), false)
  t.begin(primary)
  assert.equal(t.finish({ ...primary, clientX: 201 }), false)
})
test('pinch, lost contact and desktop right drag cannot select the ground', () => {
  const t = tapGesture()
  t.begin(primary)
  t.begin({ ...primary, isPrimary: false, pointerId: 2 })
  assert.equal(t.finish(primary), false)
  t.begin(primary)
  t.cancel()
  assert.equal(t.finish(primary), false)
  t.begin({ ...primary, button: 2 })
  assert.equal(t.finish(primary), false)
  t.begin(primary)
  assert.equal(t.finish({ ...primary, pointerId: 2 }), false)
})
