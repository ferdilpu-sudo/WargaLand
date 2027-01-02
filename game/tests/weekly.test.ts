import test from 'node:test'
import assert from 'node:assert/strict'
import { weeklySchedule } from '../src/ui/weekly.ts'

const start = Date.parse('2027-01-02T18:00:00+08:00') / 1000
const end = start + 30 * 3600

test('weekly clock rounds up real minutes and changes at both exact boundaries', () => {
  assert.equal(weeklySchedule(start - 1).left, 'Buka dalam 1 menit nyata')
  assert.equal(weeklySchedule(start).left, 'Tutup dalam 1 hari 6 jam nyata')
  assert.equal(weeklySchedule(end - 61).left, 'Tutup dalam 2 menit nyata')
  assert.equal(weeklySchedule(end - 1).left, 'Tutup dalam 1 menit nyata')
  assert.equal(weeklySchedule(end).left, 'Buka dalam 5 hari 18 jam nyata')
})

test('closed calendar shows the next full window without a duplicate opening date', () => {
  const current = weeklySchedule(start)
  const closed = weeklySchedule(end)
  assert.equal(weeklySchedule(start - 1).range, current.range)
  assert.equal(closed.range, weeklySchedule(start + 7 * 86400).range)
  assert.ok(current.next.endsWith(closed.range.split(' – ')[0]))
  assert.equal(closed.next, '')
})
