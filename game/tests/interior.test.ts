import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chestConflict } from '../src/home/interior.ts'
import { targets } from '../src/home/objects.ts'
import { fit, initial, spot } from '../src/home/plan.ts'
import { start, type State } from '../src/home/state.ts'
import { exterior } from '../src/home/street.ts'
import { apply } from '../src/home/transition.ts'
import { route, walkable } from '../src/home/walk.ts'
import { d1 } from './d1.ts'
import { execute, enter } from '../src/server/store.ts'

const home: State = { ...start(), stage: 'home', spawn: true, plot: 3, chest: 4, balance: 100 }
const draft = (s: State, value: number) => apply(s, { action: 'draftChest', value })
const move = (s: State, value: number) => apply(s, { action: 'moveChest', value })

test('a draft cannot block the bed, aisle or only doorway, or bypass confirmation', () => {
  assert.throws(() => move(home, 2))
  assert.throws(() => draft(home, 6))
  assert.throws(() => draft(start(), 1))
  for (const slot of [3, 4, 5]) {
    const s = draft(home, slot)
    assert.ok(chestConflict(s.plan, slot))
    assert.deepEqual(targets(s, true), targets(home, true))
    assert.throws(() => move(s, slot))
    assert.throws(() => move(s, 2))
    assert.equal(apply(s, { action: 'discardChest' }).chestDraft, undefined)
  }
})

test('each installed chest preserves access across turns, doors and plot edges', () => {
  for (let i = 0; i < 32; i++) {
    const plan = fit({ ...initial, turn: i % 4, door: i & 4 ? 2 : 1, x: i & 8 ? 12 : 0, z: i & 16 ? 16 : 0 })
    let s = { ...home, plan }
    for (const slot of [1, 2, 0]) {
      s = move(draft(s, slot), slot)
      assert.equal(s.chestSlot, slot)
      assert.equal(s.chestDraft, undefined)
      assert.deepEqual(exterior(s), exterior({ ...home, plan }))
      for (const item of targets(s, true)) {
        const path = route(plan, spot(plan, 0, -1), item.stand, true)
        assert.ok(path.length && path.every(q => walkable(plan, q, true)))
      }
    }
  }
})

test('D1 preserves the draft on re-entry and replay installs once without moving inventory', async () => {
  const { db, sqlite } = d1()
  sqlite.prepare("INSERT INTO residents(account,writer,plot,state) VALUES ('a','w',3,?)").run(JSON.stringify(home))
  const auth = { account: 'a', writer: 'w' }
  await execute(db, auth, { id: 'draft', action: 'draftChest', version: 0, value: 1 }, 'open')
  assert.equal((await enter(db, 'a', 'w', 'open')).state.chestDraft, 1)
  const command = { id: 'commit', version: 1, action: 'moveChest', value: 1 }
  const result = await execute(db, auth, command, 'open')
  assert.deepEqual(await execute(db, auth, command, 'open'), result)
  assert.deepEqual([result.version, result.chestSlot, result.chest, result.balance], [2, 1, 4, 100])
})
