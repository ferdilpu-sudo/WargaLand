import test from 'node:test'
import assert from 'node:assert/strict'
import { deed, gain, hint, marks, placeOf } from '../src/home/guide.ts'
import { fresh } from '../src/home/needs.ts'
import { targets } from '../src/home/objects.ts'
import { start, type State } from '../src/home/state.ts'

const at = 1_800_000_000
const home = (extra: Partial<State> = {}): State => ({
  ...start(),
  stage: 'home',
  spawn: true,
  plot: 3,
  goal: 'kebun',
  needs: fresh(at),
  ...extra,
})
const bed = (watered: boolean, age: number) => ({ planted: at - age, watered })

test('one suggestion follows the state of the resident', () => {
  assert.equal(hint(home({ needs: { ...fresh(at), fed: 20 } }), at).place, 'balai')
  assert.equal(hint(home(), at).label, 'Buka kebun')
  const growing = Array(6).fill(bed(true, 60))
  assert.match(hint(home({ garden: [bed(true, 1300), ...growing.slice(1)] }), at).text, /siap dipanen/)
  assert.equal(hint(home({ garden: growing, bag: 3 }), at).place, 'warung')
  assert.equal(hint(home({ garden: growing }), at).place, 'harjo')
  assert.equal(hint(home({ goal: 'teras', balance: 50000 }), at).place, 'terrace')
  assert.equal(hint(home({ goal: 'teras', balance: 49999 }), at).place, 'harjo')
})
test('a touched plant gets the work it needs', () => {
  const s = home({ garden: [null, bed(false, 10), bed(true, 1300), bed(true, 600), null, null] })
  const list = [0, 1, 2].map((i) => deed(s, 'garden', i, at))
  assert.deepEqual(list, ['plant', 'water', 'harvest'].map((action, value) => ({ action, value })))
  assert.equal(deed(s, 'garden', 3, at), 'Masih tumbuh · 10 menit lagi')
  // The label opens the whole garden. Places without a direct deed open their panel.
  assert.equal(deed(s, 'garden', undefined, at), undefined)
  assert.equal(deed(s, 'warung', undefined, at), undefined)
  assert.deepEqual(deed(s, 'well', undefined, at), { action: 'wash' })
  assert.equal(deed({ ...s, stage: 'choice' }, 'well', undefined, at), undefined)
})
test('every label and every placed action has a real spot to walk to', () => {
  for (const goal of ['kebun', 'teras'] as const) {
    const s = home({ goal, balance: 60000 })
    const known = [...targets(s, true), ...targets(s, false)].map((t) => t.id)
    for (const inside of [true, false]) for (const { id } of marks(s, inside, at)) assert.ok(known.includes(id), id)
  }
  for (const key of ['wash', 'rest', 'cook', 'withdrawAll', 'aid-fed']) assert.ok(placeOf(key))
  assert.equal(placeOf('supply'), undefined)
  assert.deepEqual(marks({ ...home(), stage: 'goal' }, false, at), [])
})
test('gains show money first', () => {
  const s = home({ bag: 2 })
  assert.equal(gain(s, { ...s, bag: 0, balance: 8000 }), '+Rp8.000')
  assert.equal(gain(s, { ...s, bag: 3 }), '+1 singkong')
  assert.equal(gain(s, { ...s, bag: 1 }), '')
})
