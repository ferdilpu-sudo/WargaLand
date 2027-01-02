import { apply } from '../src/home/transition.ts'
import { fairWindow } from '../src/home/fair.ts'
import { published } from '../src/home/memories.ts'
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

test('contest shares attendance independently of the fair and drops consent next week', () => {
  const { start: week, end, next } = fairWindow(season.start + 2 * 86400)
  const garden = [{ planted: week - 60, watered: true }]
  const s = { ...start(), stage: 'home' as const, plot: 1, garden }
  const first = apply(s, { action: 'contest', value: week }, week)
  const value = { start: week, share: true }
  assert.throws(() => apply(s, { action: 'contest', value }, week))
  const shared = apply(first, { action: 'contest', value }, week)
  assert.deepEqual(published(shared, end - 1), [])
  assert.deepEqual(published(shared, end), [{ plot: 1, start: week, event: 'contest' }])
  const second = apply(shared, { action: 'contest', value: next }, next)
  assert.deepEqual(published(second, next + 2 * 86400), [])
  assert.throws(() => apply(second, { action: 'contest', value }, next))
})

test('D1 keeps a simultaneous market memory when contest consent is withdrawn', async t => {
  const { start: week, end } = fairWindow(season.start + 2 * 86400)
  t.mock.timers.enable({ apis: ['Date'], now: (end - 1) * 1000 })
  const { db, sqlite } = d1()
  const writer = randomUUID()
  for (const plot of [1, 2]) {
    const { account } = await enter(db, 'yard' + plot, writer, 'open')
    const fair = { start: week, shared: plot === 1, count: 1, lantern: 'sea' }
    const contest = { start: week, shared: plot === 1, score: 3, best: 6, visible: false }
    const community = { start: week, shared: plot === 1, task: 'sweep', count: 3, points: 10 }
    const state = { ...start(), plot, version: 1, stage: 'home', fair, contest, community }
    sqlite.prepare("UPDATE residents SET plot=?,version=1,request_id='seed',command='{}',state=? WHERE account=?")
      .run(plot, JSON.stringify(state), account)
  }
  const read = async () => (await village(db, 'yard2', 'open')).memories
  assert.deepEqual(await read(), [])
  t.mock.timers.setTime(end * 1000)
  const market = { plot: 1, start: week }
  const hall = { ...market, event: 'community' }
  assert.deepEqual(await read(), [market, { ...market, event: 'contest' }, hall])
  assert.deepEqual((await enter(db, 'guest', randomUUID(), 'open')).memories, [])
  await execute(db, { account: 'yard1', writer }, {
    action: 'contest', value: { start: week, share: false }, version: 1, id: randomUUID(),
  }, 'open')
  assert.deepEqual(await read(), [market, hall])
  await execute(db, { account: 'yard1', writer }, {
    action: 'community', value: { start: week, share: false }, version: 2, id: randomUUID(),
  }, 'open')
  assert.deepEqual(await read(), [market])
  assert.equal((await village(db, 'yard2', 'open')).tally.others, 1)
})

test('volunteer consent never repeats a donation and expires at the next contribution', () => {
  const { start: week, end, next } = fairWindow(season.start + 2 * 86400)
  const home = { ...start(), stage: 'home' as const, plot: 2, chipBag: 2 }
  const help = (start: number) => ({ action: 'volunteer', value: { start, task: 'food' } })
  const consent = { action: 'community', value: { start: week, share: true } }
  assert.throws(() => apply(home, consent, week))
  const helped = apply(home, help(week), week)
  assert.deepEqual(published(helped, end), [])
  assert.throws(() => apply(helped, { action: 'community', value: null }, end))
  const shared = apply(helped, consent, end)
  assert.equal(shared.chipBag, 1)
  assert.equal(shared.harmony, helped.harmony)
  assert.deepEqual(shared.community, { ...helped.community, shared: true })
  assert.deepEqual(published(shared, end), [{ plot: 2, start: week, event: 'community' }])
  const again = apply(shared, help(next), next)
  assert.ok(!again.community?.shared)
  assert.throws(() => apply(again, consent, next))
})
