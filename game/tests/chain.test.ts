import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { settleAgenda } from '../src/home/kitchen.ts'
import { enter, execute, current } from '../src/server/store.ts'
import { d1 } from './d1.ts'

const home: State = {
  ...start(), stage: 'home', plot: 1, version: 1, spawn: true, orders: 1, bag: 1, chest: 1, oil: 1,
  garden: [0, 1, 2].map(() => ({ planted: 10, watered: false })),
}
const chain = (beds: number[], unit: number | null) => ({ action: 'scheduleChain', value: { beds, unit } })

test('two beds and one batch reserve once and complete in sequence offline', () => {
  const plan = apply(home, chain([0, 2], null), 100)
  assert.deepEqual([plan.chest, plan.bag, plan.oil], [0, 0, 0])
  assert.deepEqual(plan.watering?.map(t => t.due), [400, 700])
  assert.equal(plan.batch?.due, 1300)
  assert.equal(settleAgenda(plan, 1299).chips, undefined)
  assert.equal(settleAgenda(plan, 1300).chips, 2)
  assert.equal(settleAgenda(plan, 1500).chips, 2)
  assert.deepEqual(plan.xp, { farming: 6, cooking: 3 })
})

test('invalid or overlong plans cannot leave partial reservations', () => {
  const before = structuredClone(home)
  for (const command of [chain([], null), chain([0, 0], null), chain([0, 1, 2], null),
    chain([0, 1], 8000), chain([0], 0), chain([0], 1.5)]) {
    assert.throws(() => apply(home, command, 100, undefined, 4000))
  }
  assert.throws(() => apply(home, chain([0], 8000), 100))
  assert.throws(() => apply({ ...home, oil: 0 }, chain([0], null), 100))
  assert.deepEqual(home, before)
})

test('D1 rejects invalid prices atomically and retries the whole three-step plan once', async () => {
  const { db, sqlite } = d1()
  const writer = randomUUID()
  const { account } = await enter(db, 'chain', writer, 'open')
  const auth = { account, writer }
  sqlite.prepare("UPDATE residents SET state=?,plot=1,version=1,request_id='seed',command='{}' WHERE account=?")
    .run(JSON.stringify(home), account)
  const send = (unit: number, id = randomUUID()) =>
    execute(db, auth, { ...chain([0], unit), version: 1, id }, 'open')
  await assert.rejects(send(-1))
  assert.equal((await current(db, auth)).watering, undefined)
  const id = randomUUID()
  const saved = await send(7510, id)
  assert.deepEqual(await send(7510, id), saved)
  const due = saved.watering![0].due
  assert.equal(saved.batch?.due, due + 600)
  assert.equal(saved.batch?.auto?.due, due + 900)
  assert.ok(saved.batch?.auto?.cassava)
  assert.equal(settleAgenda(saved, due + 900).listing?.unit, 7510)
  assert.equal(saved.listing?.quantity, 2)
})
