import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { settleWater } from '../src/home/schedule.ts'
import { enter, execute, current } from '../src/server/store.ts'
import { d1 } from './d1.ts'

const t = 1800000000
const home = (): State => ({
  ...start(),
  stage: 'home',
  plot: 1,
  spawn: true,
  goal: 'kebun',
  garden: Array.from({ length: 6 }, () => ({ planted: t, watered: false })),
})
const plan = (value: unknown) => apply(home(), { action: 'scheduleWater', value }, t)
test('five minutes each, no input purchases, no automatic harvest or repeat after replanting', () => {
  const s = plan([0, 2, 3])
  assert.deepEqual(
    s.watering?.map((task) => task.due),
    [t + 300, t + 600, t + 900],
  )
  settleWater(s, t + 299)
  assert.ok(!s.garden![0]?.watered)
  settleWater(s, t + 300)
  assert.ok(s.garden![0]?.watered && !s.garden![2]?.watered)
  assert.throws(() => apply(s, { action: 'harvest', value: 0 }, t + 301))
  settleWater(s, t + 2000)
  assert.deepEqual([s.bag, s.balance, s.needs], [0, 0, undefined])
  const harvested = apply(s, { action: 'harvest', value: null }, t + 2001)
  assert.equal(harvested.bag, 3)
  const planted = apply(harvested, { action: 'plant', value: 0 }, t + 2002)
  assert.equal(settleWater(planted, t + 9000).garden![0]?.watered, false)
})
test('reject invalid tasks and duplicates, keep completed work on cancellation', () => {
  for (const value of [null, [], [1, 1], [2, 3, 4, 5], ['1'], [-1], [0.5], [6], { due: t }])
    assert.throws(() => plan(value))
  const s = plan([1, 2, 3])
  assert.throws(() => apply(s, { action: 'scheduleWater', value: [4] }, t + 2))
  const manual = apply(s, { action: 'water', value: 2 }, t + 59)
  const stopped = apply(manual, { action: 'stopWater' }, t + 601)
  assert.deepEqual(
    stopped.watering?.map((task) => task.result),
    ['watered', 'manual', 'cancelled'],
  )
  assert.equal(settleWater(stopped, t + 1200).garden![3]?.watered, false)
  assert.throws(() => apply(stopped, { action: 'scheduleWater', value: [1] }, t + 1201))
})
test('server re-entry and repeated reads settle the same saved schedule without extra items', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'schedule-fixture', writer, 'open')
  const state = { ...home(), version: 1 }
  sqlite
    .prepare("UPDATE residents SET state=?,plot=1,version=1,request_id='seed',command='{}' WHERE account=?")
    .run(JSON.stringify(state), account)
  const command = { action: 'scheduleWater', value: [0], version: 1, id: randomUUID() }
  const saved = await execute(db, { account, writer }, command, 'open')
  assert.deepEqual(await execute(db, { account, writer }, command, 'open'), saved)
  assert.equal(saved.garden![0]?.watered, false)
  sqlite.exec("UPDATE residents SET state=json_set(state,'$.watering[0].due',unixepoch()-1) WHERE plot=1")
  const auth = { account, writer: randomUUID() }
  const login = await enter(db, 'schedule-fixture', auth.writer, 'open')
  assert.equal(login.state.watering![0].result, 'watered')
  assert.deepEqual(await current(db, auth), login.state)
  assert.equal(login.state.bag, 0)
  const stopped = await execute(
    db,
    auth,
    { id: randomUUID(), version: 2, action: 'avatar', value: 'male' },
    'open',
  )
  assert.equal(stopped.garden![0]?.watered, true)
  assert.deepEqual(await current(db, auth), stopped)
})
