import assert from 'node:assert/strict'
import test from 'node:test'
import { realDay } from '../src/home/clock.ts'
import { bond } from '../src/home/harjo.ts'
import { homeSummary } from '../src/home/resume.ts'
import { start, type State } from '../src/home/state.ts'

const at = Date.parse('2027-01-02T18:00:00+08:00') / 1000
const s: State = { ...start(), stage: 'home', harjo: { ...bond(start()), closeness: 20, hosted: 1 } }

test('ready goods precede village news and an available invitation', () => {
  const goods = { ...s, chips: 2, parcel: 4 }
  const garden = [{ planted: at - 1200, watered: true }, { planted: 1, watered: false }]
  const summary = homeSummary({ ...goods, garden }, at)
  assert.equal(summary.place, 'garden')
  assert.deepEqual(summary.lines, [
    '1 petak siap panen · 2 bungkus keripik di rak peti · 4 bungkus di paket klaim',
    'Festival panen berlangsung · Pasar malam buka',
    'Pak Harjo mengajakmu makan hari ini.',
  ])
  assert.equal(homeSummary({ ...goods, garden }, at - 1).place, 'chest')
  assert.equal(homeSummary({ ...s, parcel: 1 }, at).place, 'chest')
})

test('a used invitation disappears until midnight in Bali', () => {
  const eaten = { ...s, harjo: { ...bond(s), invitedDay: realDay(at) } }
  assert.equal(homeSummary(eaten, at).lines.length, 2)
  assert.equal(homeSummary(eaten, at + 21600 - 1).place, 'warung')
  assert.equal(homeSummary(eaten, at + 21600).place, 'harjo')
  assert.equal(homeSummary(start(), at).lines.length, 2)
})
