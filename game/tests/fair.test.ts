import test from 'node:test'
import assert from 'node:assert/strict'
import { fairWindow } from '../src/home/fair.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { lanterns } from '../src/view/lanterns.ts'

const saturday = Date.parse('2027-01-02T18:00:00+08:00') / 1000
const monday = Date.parse('2027-01-04T00:00:00+08:00') / 1000
const home: State = { ...start(), plot: 1, stage: 'home', spawn: true, chipBag: 2, chips: 3 }
const act = (s: State, value: unknown, at = saturday) => apply(s, { action: 'fair', value }, at)

test('night market uses Bali weekends and rejects stale participation', () => {
  assert.equal(fairWindow(saturday - 1).next, saturday)
  assert.equal(fairWindow(saturday).end, monday)
  assert.equal(fairWindow(monday).open, false)
  assert.throws(() => act(home, saturday, saturday - 1))
  assert.throws(() => act(home, saturday, monday))
  const next = fairWindow(monday).next
  assert.equal(next, saturday + 7 * 86400)
  assert.throws(() => act(home, saturday, next))
  const joined = act(home, saturday, monday - 1)
  assert.throws(() => act(joined, saturday))
  assert.equal(joined.chipBag, 1)
  assert.deepEqual(joined.fair, { start: saturday, count: 1, lantern: 'sunset' })
  const again = act(act(joined, 'off', monday), next, next)
  assert.deepEqual(again.fair, { start: next, count: 2, lantern: 'off' })
  assert.equal(again.chipBag, 0)
})

test('samples cannot spend shelf stock and lanterns are cosmetic', () => {
  assert.throws(() => act({ ...home, chipBag: 0 }, saturday))
  assert.throws(() => act(home, 'sea'))
  const s = act(home, saturday)
  assert.throws(() => act(s, 'unknown'))
  const changed = act(s, 'sea', monday)
  assert.deepEqual(changed, { ...s, version: s.version + 1, fair: { ...s.fair, lantern: 'sea' } })
  assert.equal(changed.fair?.lantern, 'sea')
  assert.ok(lanterns('sea').children.length > 0)
})
