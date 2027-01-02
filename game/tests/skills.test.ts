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

test('bulk garden work earns once, stored pattern fills only empty beds and is level gated', () => {
  const act = (s: State, action: string, value: unknown = null) => apply(s, { action, value }, 2000)
  const s = { ...home(), garden: [null, null, null], xp: { farming: 30 } }
  const planted = act(s, 'plant', 0)
  assert.throws(() => act(planted, 'savePattern'))
  const second = act(planted, 'plant', 2)
  const saved = act(second, 'savePattern', [1])
  assert.deepEqual(saved.plantingPattern, [0, 2])
  assert.equal(saved.xp?.farming, 50)
  assert.throws(() => act(saved, 'plant', 'pattern'))
  const watered = act(saved, 'water')
  assert.equal(watered.xp?.farming, 60)
  const harvest = apply(watered, { action: 'harvest', value: 2 }, 4000)
  const next = apply(harvest, { action: 'plant', value: 'pattern' }, 4001)
  assert.deepEqual(next.garden, [{ planted: 2000, watered: true }, null, { planted: 4001, watered: false }])
  assert.equal(next.xp?.farming, 80)
})

test('only completed water tasks earn XP across skipped, cancelled and replayed settlement', () => {
  const garden = [0, 1, 2].map(() => ({ planted: 1, watered: false }))
  const plan = apply({ ...home(), garden }, { action: 'scheduleWater', value: [0, 1, 2] }, 100)
  const manual = apply(plan, { action: 'water', value: 0 }, 200)
  const stop = apply(manual, { action: 'stopWater' }, 701)
  assert.equal(settleAgenda(stop, 2000).xp?.farming, 13)
  assert.equal(settleAgenda(stop, 3000).xp?.farming, 13)
  assert.equal(settleAgenda(plan, 3000).xp?.farming, 9)
})

test('each core stage rewards once, partial placements, assistance and skipping never award XP', () => {
  const initial: State = { ...start(), stage: 'draft', plot: 1 }
  assert.equal(apply(initial, { action: 'skip' }).xp, undefined)
  let s = apply(initial, { action: 'confirm' })
  for (const value of [0, 1, 2]) s = apply(s, { action: 'mark', value })
  assert.equal(s.xp, undefined)
  assert.equal(apply(s, { action: 'assist' }).xp, undefined)
  s = apply(s, { action: 'mark', value: 3 })
  assert.equal(s.xp?.carpentry, 10)
  assert.throws(() => apply(s, { action: 'mark' }))
  assert.equal(apply(s, { action: 'assist' }).xp?.carpentry, 10)
  s = apply(s, { action: 'panel' })
  s = apply(s, { action: 'ridge', value: 0 })
  s = apply(s, { action: 'paint', value: 1 })
  assert.deepEqual(s.xp, { carpentry: 40 })
  assert.equal(s.stage, 'bed')
})

test('terrace module is private, gated and only changes the finished terrace appearance', () => {
  const terrace = { started: 10, done: true, npc: [false, false, true] }
  const s: State = { ...home(), terrace, xp: { carpentry: 50 } }
  const style = (state: State, value: unknown) => apply(state, { action: 'decorate', value }, 100)
  assert.throws(() => style({ ...s, xp: { carpentry: 49 } }, 'finish1'))
  assert.throws(() => style({ ...s, terrace: { ...terrace, done: false } }, 'motif2'))
  for (const invalid of ['restore', 'finish3', 'motif-1', { plot: 2, motif: 1 }])
    assert.throws(() => style(s, invalid))
  const saved = style(style(style(s, 'finish2'), 'motif1'), 'save')
  const changed = style(saved, 'motif0')
  assert.equal(changed.terrace?.style?.motif, 0)
  const restored = style(changed, 'restore')
  assert.deepEqual(restored.terrace, { ...terrace, style: { finish: 2, motif: 1 } })
  assert.deepEqual(restored.xp, s.xp)
  assert.equal(restored.balance, s.balance)
  assert.equal('savedTerrace' in exterior(restored)!, false)
})
