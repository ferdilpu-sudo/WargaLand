import { collected, harvestWindow, storyWindows } from '../src/home/festival.ts'
import { realDay } from '../src/home/clock.ts'
import { yardScore, medal } from '../src/home/contest.ts'
import { ribbon } from '../src/view/ribbon.ts'
import { randomUUID } from 'node:crypto'
import { d1 } from './d1.ts'
import { enter, execute, village } from '../src/server/store.ts'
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

test('only a matching consent can share a particular weekend', () => {
  const choice = { start: saturday, share: true }
  assert.throws(() => act(home, choice))
  const joined = act(home, saturday)
  for (const bad of [{ ...choice, share: 'yes' }, { ...choice, start: 0 }, {}])
    assert.throws(() => act(joined, bad))
  const shared = act(joined, choice)
  const next = fairWindow(monday).next
  const again = act(shared, next, next)
  assert.equal(again.fair?.shared, undefined)
  assert.throws(() => act(again, choice, next))
})

test('D1 board filters by permission, closure and residency and honors withdrawal', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: saturday * 1000 })
  const { db, sqlite } = d1()
  async function resident(plot: number) {
    const writer = randomUUID()
    const { account } = await enter(db, 'fair' + plot, writer, 'open')
    sqlite.prepare("UPDATE residents SET plot=?,version=1,request_id='seed',command='{}',state=? WHERE account=?")
      .run(plot, JSON.stringify({ ...home, plot, version: 1 }), account)
    return { account, writer }
  }
  const owner = await resident(1)
  const reader = await resident(2)
  const read = async () => (await village(db, reader.account, 'open')).memories
  const join = { action: 'fair', version: 1, id: randomUUID(), value: saturday }
  const saved = await execute(db, owner, join, 'open')
  assert.deepEqual(await execute(db, owner, join, 'open'), saved)
  assert.equal(saved.chipBag, 1)
  await execute(db, reader, { ...join, id: randomUUID() }, 'open')
  const share = { action: 'fair', version: 2, id: randomUUID(), value: { start: saturday, share: true } }
  await execute(db, owner, share, 'open')
  assert.deepEqual(await read(), [])
  t.mock.timers.setTime(monday * 1000)
  assert.deepEqual(await read(), [{ plot: 1, start: saturday }])
  assert.deepEqual((await enter(db, 'newcomer', randomUUID(), 'open')).memories, [])
  assert.deepEqual((await enter(db, 'fair2', randomUUID(), 'open')).memories, [{ plot: 1, start: saturday }])
  await execute(db, owner, { ...share, version: 3, id: randomUUID(), value: { start: saturday, share: false } }, 'open')
  assert.deepEqual(await read(), [])
})

const judge = (s: State, value: unknown, at = saturday) => apply(s, { action: 'contest', value }, at)

test('yard contest scores actual watered beds or an inaugurated terrace, without spending stock', () => {
  const wet = { planted: saturday - 1500, watered: true }
  const garden = [wet, wet, wet, null, null, { planted: saturday, watered: false }]
  const s = { ...home, garden }
  assert.throws(() => judge(home, saturday))
  assert.throws(() => judge(s, { start: saturday, score: 6 }))
  assert.throws(() => judge(s, saturday, saturday - 1))
  assert.throws(() => judge(s, saturday, monday))
  assert.throws(() => judge(s, 'show'))
  const entered = judge(s, saturday)
  assert.deepEqual(entered, { ...s, version: s.version + 1, contest: { start: saturday, score: 3, best: 3, visible: true } })
  assert.throws(() => judge(entered, saturday))
  const terrace = { started: 1, done: false, npc: [true, true, true] }
  assert.equal(yardScore({ ...home, terrace }), 0)
  assert.equal(yardScore({ ...home, terrace: { ...terrace, done: true } }), 6)
  assert.deepEqual([1, 2, 3, 5, 6].map(medal), ['Perunggu', 'Perunggu', 'Perak', 'Perak', 'Emas'])
})

test('a lower weekly score keeps the best ribbon and respects the display setting', () => {
  const wet = { planted: saturday, watered: true }
  const gold = judge({ ...home, garden: Array(6).fill(wet) }, saturday)
  const hidden = judge(gold, 'hide', monday)
  const next = fairWindow(monday).next
  const s = { ...hidden, garden: [wet, null, null, null, null, null] }
  assert.throws(() => judge(s, saturday, next))
  const again = judge(s, next, next)
  assert.deepEqual(again.contest, { start: next, score: 1, best: 6, visible: false })
  assert.equal(judge(again, 'show', next).contest?.visible, true)
  assert.ok(ribbon(0.5, 6).children.length > 0)
})

test('hall volunteering shares the terrace cap and resets each weekend', () => {
  const help = (s: State, task: string, at = saturday, start = saturday) =>
    apply(s, { action: 'volunteer', value: { start, task } }, at)
  assert.throws(() => help(home, 'other'))
  assert.throws(() => help(home, 'sweep', monday))
  assert.throws(() => help({ ...home, chipBag: 0 }, 'food'))
  const s = help({ ...home, chipBag: 0 }, 'sweep')
  assert.equal(s.needs?.clean, 75)
  assert.equal(s.harmony, 10)
  assert.equal(s.helped?.count, 1)
  assert.throws(() => help({ ...s, chipBag: 2 }, 'food'))
  const capped = help({ ...home, helped: { day: realDay(saturday), plots: [2, 3, 4], count: 3 } }, 'food')
  assert.equal(capped.chipBag, 1)
  assert.equal(capped.community?.points, 0)
  const next = fairWindow(monday).next
  assert.throws(() => help(capped, 'sweep', next))
  const again = help(capped, 'sweep', next, next)
  assert.equal(again.community?.count, 2)
  assert.equal(again.harmony, 10)
})

test('D1 counts each helper once across retries and returns only the other participant count', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: saturday * 1000 })
  const { db, sqlite } = d1()
  async function contribute(plot: number) {
    const writer = randomUUID()
    const { account } = await enter(db, 'helper' + plot, writer, 'open')
    sqlite.prepare("UPDATE residents SET plot=?,version=1,request_id='seed',command='{}',state=? WHERE account=?")
      .run(plot, JSON.stringify({ ...home, plot, version: 1 }), account)
    const req = { action: 'volunteer', id: randomUUID(), version: 1, value: { start: saturday, task: 'food' } }
    const send = () => execute(db, { account, writer }, req, 'open')
    const result = await send()
    assert.equal(result.chipBag, 1)
    assert.equal(result.harmony, 10)
    assert.deepEqual(await send(), result)
    return account
  }
  const a = await contribute(1)
  const tally = async () => (await village(db, a, 'open')).tally
  assert.deepEqual(await tally(), { start: saturday, others: 0 })
  await contribute(2)
  assert.deepEqual(await tally(), { start: saturday, others: 1 })
  const next = fairWindow(monday).next
  t.mock.timers.setTime(next * 1000)
  assert.deepEqual(await tally(), { start: next, others: 0 })
})

test('festival rolls over at midnight WITA across years and leap days', () => {
  const jan = Date.parse('2028-01-01T00:00:00+08:00') / 1000
  assert.equal(harvestWindow(jan - 1).next, jan)
  const { start, end, open, next } = harvestWindow(jan)
  assert.equal(start, jan)
  assert.equal(open, true)
  assert.equal(harvestWindow(end - 1).open, true)
  assert.equal(harvestWindow(jan + 7 * 86400).open, false)
  assert.equal(next, Date.parse('2028-04-01T00:00:00+08:00') / 1000)
})

test('festival spends one cassava per season and keeps the ornament setting', () => {
  const { start, end, next } = harvestWindow(saturday)
  const join = (s: State, value: unknown, at = saturday) => apply(s, { action: 'festival', value }, at)
  const ready = { ...home, bag: 2 }
  assert.throws(() => join({ ...home, bag: 0 }, start))
  assert.throws(() => join(ready, 'show'))
  assert.throws(() => join(ready, start, end))
  const first = join(ready, start)
  assert.equal(first.bag, 1)
  assert.equal(first.festival?.visible, true)
  assert.throws(() => join(first, start))
  assert.throws(() => join(first, start, next))
  const second = join(join(first, 'hide', end), next, next)
  assert.equal(second.bag, 0)
  assert.equal(second.festival?.count, 2)
  assert.equal(second.festival?.visible, false)
  assert.equal(join(second, 'show', next).festival?.visible, true)
})

test('Tejakula stories survive skipped seasons, legacy saves and annual repeats', () => {
  const jan = harvestWindow(saturday).start
  const legacy = { ...home, bag: 5, festival: { start: jan, count: 1, visible: false } }
  assert.deepEqual(collected(undefined), [])
  assert.deepEqual(collected(legacy.festival), [0])
  const attend = (s: State, month: number) => {
    const at = Date.UTC(2027, month, 2) / 1000
    return apply(s, { action: 'festival', value: harvestWindow(at).start }, at)
  }
  const july = attend(legacy, 6)
  assert.deepEqual(collected(july.festival), [0, 2])
  const again = attend(july, 12)
  assert.deepEqual(collected(again.festival), [0, 2])
  assert.equal(again.festival?.count, 3)
  const full = attend(attend(again, 15), 21)
  assert.deepEqual(collected(full.festival), [0, 2, 1, 3])
  assert.equal(full.festival?.visible, false)
})

test('story calendar skips collected quarters and rolls over at the exact WITA close', () => {
  const jan = Date.parse('2028-01-01T00:00:00+08:00') / 1000
  const { end } = harvestWindow(jan)
  const windows = storyWindows(end - 1, [1, 2])
  assert.deepEqual(windows.map(w => [w.quarter, w.open]), [[0, true], [3, false]])
  const next = storyWindows(end, [1, 2])
  assert.deepEqual(next.map(w => w.quarter), [3, 0])
  assert.equal(next[1].start, Date.parse('2029-01-01T00:00:00+08:00') / 1000)
  assert.equal(storyWindows(jan - 1, [3])[0].start, jan)
  assert.deepEqual(storyWindows(jan, [0, 1, 2, 3]), [])
})

test('festival sharing requires a matching season and expires on the next participation', () => {
  const { start, next } = harvestWindow(saturday)
  const act = (s: State, value: unknown, at = saturday) => apply(s, { action: 'festival', value }, at)
  const first = act({ ...home, bag: 2 }, start)
  assert.throws(() => act(first, { start: next, share: true }))
  assert.throws(() => act(first, { start, share: 'yes' }))
  const shared = act(first, { start, share: true })
  assert.deepEqual(shared.festival, { ...first.festival, shared: true })
  assert.equal(shared.bag, 1)
  const second = act(shared, next, next)
  assert.ok(!second.festival?.shared)
  assert.throws(() => act(second, { start, share: true }, next))
})
