import { randomUUID } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { harvestWindow } from '../src/home/festival.ts'
import { start } from '../src/home/state.ts'
import { enter, execute, village } from '../src/server/store.ts'
import { d1 } from './d1.ts'

const season = harvestWindow(Date.parse('2027-01-02T18:00:00+08:00') / 1000)

test('festival board releases only consented public fields to residents after closure', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: (season.end - 1) * 1000 })
  const { db, sqlite } = d1()
  const writer = randomUUID()
  for (const plot of [1, 2]) {
    const { account } = await enter(db, 'home' + plot, writer, 'open')
    const festival = { start: season.start, visible: true, stories: [0, 1], count: 3 }
    const state = { ...start(), plot, version: 1, stage: 'home', festival }
    sqlite.prepare("UPDATE residents SET plot=?,version=1,request_id='seed',command='{}',state=? WHERE account=?")
      .run(plot, JSON.stringify(state), account)
  }
  const consent = (share: boolean, version: number) => execute(db, { account: 'home1', writer },
    { action: 'festival', value: { start: season.start, share }, version, id: randomUUID() }, 'open')
  const read = async () => (await village(db, 'home2', 'open')).memories
  await consent(true, 1)
  assert.deepEqual(await read(), [])
  t.mock.timers.setTime(season.end * 1000)
  assert.deepEqual(await read(), [{ plot: 1, start: season.start, event: 'festival' }])
  assert.deepEqual((await enter(db, 'visitor', randomUUID(), 'open')).memories, [])
  await consent(false, 2)
  assert.deepEqual(await read(), [])
})
