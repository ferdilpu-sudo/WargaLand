import { skillKeys, thresholds } from '../src/home/skills.ts'
import { bond } from '../src/home/harjo.ts'
import { friendStep, snackStep } from '../src/home/friendGoal.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { milestones } from '../src/home/book.ts'
import { harvestWindow } from '../src/home/festival.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'

const jan = harvestWindow(Date.parse('2027-01-02T18:00:00+08:00') / 1000).start
const home: State = { ...start(), stage: 'home', plot: 1, bag: 5 }
const focus = (s: State, value: unknown) => apply(s, { action: 'focus', value }, jan)

test('story goal counts legacy seasons and ignores duplicate years and changes of focus', () => {
  const legacy = { ...home, festival: { start: jan, count: 5, visible: true } }
  const selected = focus(legacy, 'stories')
  assert.equal(milestones(selected).stories.count, 1)
  assert.equal(selected.bag, 5)
  let s = focus(selected, 'stall')
  let at = jan
  for (const count of [2, 3, 4, 4]) {
    at = harvestWindow(at).next
    s = apply(s, { action: 'festival', value: at }, at)
    assert.equal(milestones(s).stories.count, count)
    assert.equal(milestones(s).stories.done, count === 4)
  }
  assert.equal(milestones(focus(focus(s, null), 'stories')).stories.done, true)
})

test('three private contributions count across gaps, different tasks and changes of focus', () => {
  const saturday = Date.parse('2027-01-02T18:00:00+08:00') / 1000
  const help = (s: State, week: number, task: string) => {
    const start = saturday + week * 7 * 86400
    return apply(s, { action: 'volunteer', value: { start, task } }, start)
  }
  const first = help({ ...home, chipBag: 2 }, 0, 'food')
  const selected = focus(first, 'volunteering')
  assert.equal(milestones(selected).volunteering.count, 1)
  assert.throws(() => help(selected, 0, 'sweep'))
  const second = help(focus(selected, 'stories'), 2, 'sweep')
  assert.equal(milestones(second).volunteering.done, false)
  const final = help(focus(second, null), 6, 'food')
  assert.equal(milestones(focus(final, 'volunteering')).volunteering.done, true)
  assert.equal(final.chipBag, 0)
  assert.ok(!final.community?.shared)
})

test('friend goal needs both a meal and closeness and never spends stock on selection', () => {
  const h = { ...bond(home), closeness: 20 }
  const selected = focus({ ...home, harjo: h }, 'friend')
  assert.equal(milestones(selected).friend.count, 1)
  assert.equal(milestones(selected).friend.done, false)
  assert.equal(selected.bag, home.bag)
  assert.equal(milestones({ ...home, harjo: { ...h, closeness: 19.9, hosted: 1 } }).friend.done, false)
  const served = apply(selected, { action: 'host' }, jan + 18 * 75)
  assert.equal(milestones(focus(focus(served, 'stories'), 'friend')).friend.done, true)
})

test('friend tips respect village hours, reserved food and the real daily limit', () => {
  const s = { ...home, feast: 1, bag: 0 }
  assert.match(friendStep(s, jan + 16 * 75), /1 singkong lagi/)
  assert.match(friendStep({ ...s, bag: 1 }, jan + 16 * 75), /Sekarang sore/)
  assert.match(friendStep(home, jan + 21 * 75), /pos ronda/)
  const capped = { ...home, harjo: { ...bond(home), hosted: 1, day: 0, points: 10 } }
  assert.match(friendStep(capped, 0), /Batas kedekatan/)
  assert.match(friendStep(capped, 86400), /topik baru/)
})

test('best friend focus requires friendship and both the finished story and 50 closeness', () => {
  assert.throws(() => focus(home, 'bestFriend'))
  const harjo = { ...bond(home), closeness: 50, hosted: 1 }
  const friend = focus({ ...home, harjo }, 'bestFriend')
  assert.equal(milestones(friend).bestFriend.done, false)
  const finished = { ...harjo, snack: 'done' as const }
  assert.equal(milestones({ ...home, harjo: { ...finished, closeness: 49.9 } }).bestFriend.done, false)
  assert.equal(milestones(focus({ ...home, harjo: finished }, 'bestFriend')).bestFriend.done, true)
})

test('snack guidance follows actual supplies and changing focus preserves the story', () => {
  const harjo = { ...bond(home), closeness: 25, hosted: 1, snack: 'accepted' as const }
  const accepted = focus({ ...home, harjo }, 'bestFriend')
  assert.match(snackStep(accepted).tip!, /Dapur/)
  assert.equal(snackStep({ ...accepted, parcel: 2 }).place, 'chest')
  assert.equal(snackStep({ ...accepted, chips: 1 }).place, 'chest')
  const packed = { ...accepted, chipBag: 1, chips: 2 }
  assert.equal(snackStep(packed).place, 'balai')
  const shared = apply(focus(packed, 'friend'), { action: 'shareSnack' }, jan)
  assert.equal(shared.chipBag, 0)
  assert.equal(snackStep(focus(shared, 'bestFriend')).place, 'harjo')
  const done = apply(shared, { action: 'finishSnack' }, jan)
  assert.equal(milestones(done).bestFriend.count, 1)
  assert.equal(snackStep(done).tip, undefined)
})

test('each skill goal uses the second rank and credits earlier XP without changing other skills', () => {
  for (const key of skillKeys) {
    const s = focus({ ...home, xp: { [key]: 49 } }, key)
    assert.equal(milestones(s)[key].target, thresholds[1])
    assert.equal(milestones(s)[key].count, 49)
    assert.ok(!milestones(s)[key].done)
    assert.deepEqual(focus(s, null).xp, s.xp)
    assert.ok(milestones({ ...s, xp: { [key]: 50 } })[key].done)
    assert.ok(milestones({ ...s, xp: { [key]: 700 } })[key].done)
  }
  assert.throws(() => focus(home, 'unknownSkill'))
})

test('earning cooking XP while focused on farming still completes the cooking goal', () => {
  const s = focus({ ...home, xp: { cooking: 40 } }, 'farming')
  const cooked = apply(s, { action: 'cook' }, jan)
  assert.equal(milestones(cooked).farming.count, 0)
  assert.equal(milestones(focus(cooked, 'cooking')).cooking.done, true)
})

test('terrace savings use owned stock and spend nothing when changing goals', () => {
  const s = focus({ ...home, balance: 49000 }, 'savings')
  assert.equal(milestones(s).savings.target, 50000)
  assert.equal(milestones(s).savings.done, false)
  const stocked = { ...s, materials: { ubin: 3, tiang: 1, panel: 2 } }
  const back = focus(focus(stocked, 'friend'), 'savings')
  assert.equal(back.balance, 49000)
  assert.deepEqual(back.materials, stocked.materials)
  assert.equal(milestones(back).savings.target, 35000)
  assert.equal(milestones(back).savings.done, true)
  assert.equal(milestones({ ...back, balance: 34999 }).savings.done, false)
})

test('the savings goal stays complete after materials are paid for', () => {
  const funded = focus({ ...home, goal: 'teras', balance: 50000 }, 'savings')
  assert.equal(milestones(funded).savings.done, true)
  assert.throws(() => apply(funded, { action: 'build', value: [true, false, false] }, jan))
  const paid = apply(funded, { action: 'build', value: [false, false, false] }, jan)
  assert.equal(paid.balance, 0)
  assert.equal(milestones(paid).savings.done, true)
})
