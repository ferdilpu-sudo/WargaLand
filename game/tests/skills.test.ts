import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rank } from '../src/home/skills.ts'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { settleAgenda } from '../src/home/kitchen.ts'
import { exterior } from '../src/home/street.ts'
import { skills } from '../src/ui/skills.ts'

const home = (): State => ({ ...start(), stage: 'home', plot: 1, spawn: true, bag: 6, oil: 1 })
test('skill boundaries use cumulative XP and maximum rank has no imaginary next level', () => {
  for (const [i, xp] of [0, 50, 150, 350, 700].entries()) {
    assert.equal(rank(xp).level, i + 1)
    assert.equal(rank(xp).floor, xp)
    if (xp) assert.equal(rank(xp - 1).level, i)
  }
  assert.equal(rank(711).next, undefined)
  assert.match(skills({ ...home(), xp: { cooking: 701 } }), /Tingkat tertinggi/)
})

test('only completed recipes earn private cooking XP, once even in a full chest', () => {
  const s = home()
  const meal = apply(s, { action: 'cook', value: { xp: 700 } }, 100)
  assert.deepEqual(meal.xp, { cooking: 10 })
  assert.deepEqual(exterior(meal), exterior(s))
  const batch = apply({ ...meal, chips: 6 }, { action: 'makeChips' }, 200)
  const cancelled = apply(batch, { action: 'stopChips' }, 799)
  assert.equal(settleAgenda(cancelled, 900).xp?.cooking, 10)
  assert.equal(settleAgenda(batch, 799).xp?.cooking, 10)
  assert.equal(settleAgenda(batch, 800).xp?.cooking, 13)
  assert.equal(batch.parcel, 2)
  assert.equal(settleAgenda(batch, 10000).xp?.cooking, 13)
})

test('active garden contract awards trading XP only on delivery', () => {
  const s = { ...home(), order: { quantity: 5, due: 300, unit: 4000 } }
  assert.equal(apply(s, { action: 'release' }, 101).xp, undefined)
  assert.throws(() => apply(s, { action: 'deliver' }, 300))
  const paid = apply(s, { action: 'deliver' }, 101)
  assert.deepEqual(paid.xp, { trading: 10 })
  assert.throws(() => apply(paid, { action: 'deliver' }, 102))
})
