import test from 'node:test'
import assert from 'node:assert/strict'
import { exterior, pedestrian } from '../src/home/street.ts'
import { start } from '../src/home/state.ts'

test('Only occupied houses with a spawn have a public exterior', () => {
  const s = start()
  s.balance = 16000
  s.chest = 4
  s.plot = 13
  assert.equal(exterior(s), null)
  s.spawn = true
  assert.deepEqual(exterior(s), { id: 13, paint: 0, ridge: 0, plan: s.plan })
})
test('Movement uses elapsed server time, stops on silence and rejects replay', () => {
  const p = pedestrian(6, false, 0)
  for (const bad of [null, {}, '1,5', '1,-1,3', '0,1', '2,0.5', '0,NaN'])
    assert.equal(p.input(bad, 50), false)
  assert.ok(p.input('1,1', 100))
  assert.equal(p.input('1,-1', 200), false)
  assert.deepEqual(p.step(200), [6, 7.27, 1, 0])
  assert.deepEqual(p.step(1900), [6, 7.27, 0, 0])
  assert.equal(p.expired(8101), true)
})
test('Even rapid movement requests stay inside the village', () => {
  const p = pedestrian(30, true, 0)
  for (let i = 1; i <= 50; i++) {
    p.input(i + ',1', i * 200)
    p.step(i * 200)
  }
  assert.equal(p.step(10200)[1], 70)
})
