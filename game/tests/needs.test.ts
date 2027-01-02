import { test } from 'node:test'
import assert from 'node:assert/strict'
import { duration, fresh, labor, needsOf, passTime, restTime } from '../src/home/needs.ts'
import { start, type Needs, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'

const t0 = 1_800_000_000
const home = (needs: Partial<Needs> = {}, extra: Partial<State> = {}): State => ({
  ...start(), stage: 'home', spawn: true, goal: 'kebun', plot: 1, needs: { ...fresh(t0), ...needs }, ...extra,
})
const act = (s: State, action: string, value: unknown = null, at = t0) => apply(s, { action, value }, at)
const values = (s: State) => [s.needs!.fed, s.needs!.energy, s.needs!.clean, s.needs!.mood]

test('hunger follows active minutes and stops while the resident is away', () => {
  let s = home({}, { chest: 9 })
  for (let i = 1; i <= 10; i++) s = act(s, i % 2 ? 'withdraw' : 'deposit', 1, t0 + i * 30)
  s = act(s, 'withdraw', 1, t0 + 300)
  assert.equal(s.needs!.fed, 70)
  const returnAt = t0 + 9 * 86400
  const resumed = act(s, 'deposit', 1, returnAt)
  assert.deepEqual(values(resumed), values(s))
  assert.equal(act(resumed, 'withdraw', 1, returnAt + 30).needs!.fed, 69)
  // A clock that runs backwards never restores anything.
  assert.equal(act(s, 'deposit', 1, t0).needs!.fed, 70)
  assert.deepEqual(values(act({ ...home(), needs: undefined }, 'wash')), [80, 80, 100, 80])
})

test('garden work costs the same whether beds are tended together or one by one', () => {
  const tilled = act(home(), 'till')
  assert.deepEqual(values(tilled), [80, 72, 68, 80])
  const together = act(tilled, 'plant')
  let single = tilled
  for (let i = 0; i < 6; i++) single = act(single, 'plant', i)
  assert.deepEqual(values(single), values(together))
  assert.deepEqual(values(together), [80, 72, 56, 80])
  assert.deepEqual(values(act(together, 'water')), [80, 72, 56, 80])
})

test('the third identical job in a row lowers the mood until the work changes', () => {
  const s = home()
  const moods = ['a', 'a', 'a', 'a', 'b', 'a', 'a'].map((job) => (labor(s, job, {}, t0), s.needs!.mood))
  assert.deepEqual(moods, [80, 80, 74, 68, 68, 68, 68])
})

test('low conditions change physical work only below 25', () => {
  const tired = (energy: number) => duration(home({ energy }), 40, t0)
  assert.deepEqual([tired(25), tired(24.99), tired(0)], [40, 46, 46])
  const hungry = home({ fed: 24 })
  labor(hungry, 'x', { heavy: true }, t0)
  assert.equal(hungry.needs!.energy, 70)
  const empty = home({ energy: 3, clean: 1 })
  labor(empty, 'x', { heavy: true, mud: 12 }, t0)
  assert.deepEqual(values(empty), [80, 0, 0, 80])
})

test('meals, rest and washing restore the documented amounts', () => {
  const s = home({ fed: 10, energy: 10, clean: 10 }, { chest: 1, bag: 2 })
  const fed = act(s, 'cook')
  assert.deepEqual([fed.needs!.fed, fed.chest, fed.bag], [55, 0, 1])
  assert.throws(() => act(fed, 'cook'), /dua singkong/)
  assert.equal(act(s, 'wash').needs!.clean, 75)
  assert.throws(() => act(s, 'wake'))
  const resting = act(s, 'rest')
  assert.throws(() => act(resting, 'wake', null, t0 + restTime - 1), /belum selesai/)
  const awake = act(resting, 'wake', null, t0 + restTime)
  assert.equal(awake.needs!.energy, 60)
  assert.throws(() => act(awake, 'wake', null, t0 + 99))
  // Getting up early gives nothing.
  assert.throws(() => act(act(resting, 'wash'), 'wake', null, t0 + 99))
})

test('a resident with nothing can recover at the hall at 23.00 without a loan', () => {
  const broke = home({ fed: 5, energy: 5, clean: 5, mood: 5 })
  let s = broke
  for (const meter of ['fed', 'energy', 'clean', 'mood']) s = act(s, 'aid', meter)
  assert.deepEqual(values(s), [40, 40, 40, 40])
  assert.deepEqual([s.balance, s.bag, s.chest], [0, 0, 0])
  for (const bad of ['fed', 'at', '__proto__', null, 3]) assert.throws(() => act(s, 'aid', bad))
  assert.ok(act(s, 'till').garden)
  passTime(s, t0 + 60)
  assert.equal(needsOf(s, t0).fed, 38)
})

test('an idle gap is not billed as a minute and a backwards clock cannot rebill active time', () => {
  const s = home({})
  passTime(s, t0 + 60)
  assert.equal(s.needs!.fed, 78)
  passTime(s, t0 + 121)
  passTime(s, t0 + 110)
  passTime(s, t0 + 121)
  assert.equal(s.needs!.fed, 78)
  passTime(s, t0 + 151)
  assert.equal(s.needs!.fed, 77)
})
