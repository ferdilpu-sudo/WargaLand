import assert from 'node:assert/strict'
import test from 'node:test'
import { start } from '../src/home/state.ts'
import { pendingTasks } from '../src/ui/agendaTools.ts'

test('agenda exit counts only remaining steps, including posting after cooking', () => {
  const watering = [{ index: 0, planted: 1, due: 300 }]
  const batch = { due: 900, fromChest: 2, auto: { unit: 8000, due: 1200 } }
  const s = { ...start(), watering, batch }
  assert.equal(pendingTasks(start()), 0)
  assert.equal(pendingTasks(s), 3)
  assert.equal(pendingTasks({ ...s, batch: { ...batch, auto: { ...batch.auto, stopped: true } } }), 2)
  assert.equal(pendingTasks({ ...s, batch: { ...batch, result: 'cancelled' } }), 1)
  const done = { ...s, watering: [{ ...watering[0], result: 'watered' as const }] }
  assert.equal(pendingTasks({ ...done, batch: { ...batch, result: 'held' } }), 1)
  assert.equal(pendingTasks({ ...done, batch: { ...batch, result: 'listed' } }), 0)
})
