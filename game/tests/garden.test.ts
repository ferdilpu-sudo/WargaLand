import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { enter, execute } from '../src/server/store.ts'
import { setClock, now, villageTime } from '../src/home/clock.ts'
import { growth, statuses } from '../src/home/garden.ts'
import { homeWatch } from '../src/home/watch.ts'
import { gardenTarget } from '../src/home/objects.ts'
import { issue } from '../src/home/plan.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { route, walkable } from '../src/home/walk.ts'
import { garden } from '../src/home/yard.ts'

const t0 = 1_800_000_000
const home = (): State => ({ ...start(), plot: 1, stage: 'home', spawn: true, goal: 'kebun', chest: 2 })
const act = (s: State, action: string, value: unknown = null, at = t0) => apply(s, { action, value }, at)

test('village time follows the 30 minute day on every device', () => {
  assert.deepEqual(villageTime(0), { hour: 0, period: 'malam', label: '00.00' })
  const at = (hour: number) => villageTime(t0 - (t0 % 1800) + hour * 75).period
  assert.deepEqual([4, 5, 9, 10, 15, 16, 20, 21, 23].map(at), [
    'malam', 'pagi', 'pagi', 'siang', 'siang', 'sore', 'sore', 'malam', 'malam',
  ])
  setClock(t0)
  assert.ok(Math.abs(now() - t0) <= 1)
  setClock()
})

test('six seeds become six cassava after twenty minutes and one watering', () => {
  let s = act(home(), 'till')
  assert.throws(() => act(s, 'till'))
  assert.throws(() => act(s, 'harvest'))
  s = act(s, 'plant')
  assert.throws(() => act(s, 'plant', 0))
  s = act(s, 'water', null, t0 + 60)
  assert.throws(() => act(s, 'water', 3))
  assert.throws(() => act(s, 'harvest', null, t0 + growth - 1))
  const late = t0 + growth * 500
  const done = act(s, 'harvest', null, late)
  assert.deepEqual([done.bag, done.chest, done.balance], [6, 2, 0])
  assert.deepEqual(statuses(done, late), Array(6).fill('empty'))
  assert.throws(() => act(done, 'harvest', null, late))
  // Every bed has its replacement seed.
  assert.equal(act(done, 'plant', null, late).garden?.filter(Boolean).length, 6)
})

test('beds are tended one at a time, and a dry plant waits for water', () => {
  let s = act(act(home(), 'till'), 'plant', 2)
  assert.deepEqual(statuses(s, t0 + growth * 2), ['empty', 'empty', 'dry', 'empty', 'empty', 'empty'])
  assert.throws(() => act(s, 'harvest', 2, t0 + growth * 2))
  s = act(s, 'water', 2, t0 + growth * 2)
  s = act(s, 'harvest', 2, t0 + growth * 2)
  assert.equal(s.bag, 1)
  for (const bad of [-1, 6, 1.5, '0', {}]) assert.throws(() => act(s, 'plant', bad))
})

test('the garden needs its plan and survives a change of plan', () => {
  for (const goal of ['teras', null] as const) assert.throws(() => act({ ...home(), goal }, 'till'))
  for (const action of ['plant', 'water', 'harvest']) assert.throws(() => act(home(), action))
  assert.throws(() => act({ ...home(), stage: 'goal' }, 'till'))
  const planted = act(act(home(), 'till'), 'plant')
  const changed = act(planted, 'goal', 'teras')
  assert.deepEqual(changed.garden, planted.garden)
  assert.ok(act(changed, 'water'))
})

test('the page refreshes once per visible change', () => {
  const watch = homeWatch()
  assert.equal(watch(start(), t0), undefined)
  const s = act(act(act(home(), 'till'), 'plant'), 'water')
  assert.deepEqual(watch(s, t0), { grown: true, ripened: false })
  assert.equal(watch(s, t0), undefined)
  assert.deepEqual(watch(s, t0 + 60), { grown: false, ripened: false })
  assert.deepEqual(watch(s, t0 + growth), { grown: true, ripened: true })
  // A new part of the day changes the village too.
  assert.equal(homeWatch()(home(), t0)?.grown, true)
  assert.deepEqual(watch(act(s, 'harvest', 0, t0 + growth), t0 + growth), { grown: true, ripened: false })
})

test('every legal house can reach a place beside its garden', () => {
  for (let turn = 0; turn < 4; turn++)
    for (const door of [1, 2])
      for (let x = 1; x < 8; x++)
        for (let z = 1; z < 11; z++) {
          const plan = { x, z, turn, door, frame: 0 }
          if (issue(plan)) continue
          const { stand } = gardenTarget(plan)
          const beds = garden(plan)
          assert.ok(walkable(plan, stand, false))
          const [cx, cz] = [stand.x + 6, stand.z + 8]
          assert.ok(cx < beds.x || cx > beds.x + beds.w || cz < beds.z || cz > beds.z + beds.d)
          assert.ok(route(plan, { x: 0, z: 8 }, stand, false).length, JSON.stringify(plan))
        }
})

test('the server decides when a plant is ripe', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account, now: sent } = await enter(db, 'tani', writer, 'open')
  assert.ok(Math.abs(sent! - Date.now() / 1000) < 5)
  const grown = Math.floor(Date.now() / 1000) - growth
  const planted = (at: number) => ({ planted: at, watered: true })
  const state = { ...home(), version: 1, garden: [planted(grown), planted(grown + 300), null, null, null, null] }
  sqlite
    .prepare(`UPDATE residents SET plot=1,version=1,request_id='setup',command='{}',state=? WHERE account=?`)
    .run(JSON.stringify(state), account)
  const send = (value: unknown, version: number) =>
    execute(db, { account, writer }, { action: 'harvest', value, id: randomUUID(), version }, 'open')
  await assert.rejects(send(1, 1))
  const next = await send(0, 1)
  assert.deepEqual([next.bag, next.garden![0]], [1, null])
  await assert.rejects(send(0, 2))
})
