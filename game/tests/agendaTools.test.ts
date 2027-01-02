import { agendaReport, pendingTasks } from '../src/home/agendaReport.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { start } from '../src/home/state.ts'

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

const batch = { due: 600, fromChest: 2, auto: { unit: 8000, due: 900, cassava: 4000 } }

test('report separates skipped and cancelled beds from successful watering', () => {
  const bed = { index: 0, planted: 1, due: 300 }
  const { water } = agendaReport({ ...start(), watering: [
    { ...bed, result: 'manual' }, { ...bed, index: 1, result: 'changed' }, { ...bed, index: 2, result: 'cancelled' },
  ] })
  assert.equal(water, 'Penyiraman · 1 sudah ada air · 1 tanaman berubah · 1 dibatalkan')
  assert.equal(agendaReport({ ...start(), watering: [bed] }).water, '')
})

test('storage report explains fallback, cancellation and collection without reissuing goods', () => {
  const s = { ...start(), parcel: 2, batch: { ...batch, result: 'parcel' as const } }
  assert.match(agendaReport(s).batch, /Meja tidak tersedia.*paket klaim/)
  assert.equal(agendaReport(s).inventory, true)
  assert.equal(agendaReport({ ...s, parcel: 0 }).inventory, false)
  const stopped = { ...batch, auto: { ...batch.auto, stopped: true } }
  assert.match(agendaReport({ ...s, batch: { ...stopped, result: 'chest' } }).batch, /dibatalkan.*rak peti/)
  assert.match(agendaReport({ ...s, batch: { ...batch, result: 'cancelled' } }).batch, /dikembalikan/)
  assert.equal(s.parcel, 2)
})

test('posting and holding are not sales and an older receipt never replaces a storage result', () => {
  const lastConsignment = { ticket: 4, unit: 8000, cassava: 4000 }
  const listing = { ticket: 4, quantity: 2, unit: 8000 }
  const s = { ...start(), lastConsignment, listing, batch: { ...batch, result: 'listed' as const } }
  assert.equal(agendaReport(s).sales?.net, 0)
  assert.equal(agendaReport({ ...s, listing: { ...listing, quantity: 1 } }).sales?.net, 7600)
  assert.equal(agendaReport({ ...s, listing: undefined, lastConsignment: { ...lastConsignment, returned: 2 } }).sales?.net, 0)
  for (const result of ['held', 'chest', 'parcel', 'cancelled'] as const)
    assert.equal(agendaReport({ ...s, batch: { ...batch, result } }).sales, undefined)
})
