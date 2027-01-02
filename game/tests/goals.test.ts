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
