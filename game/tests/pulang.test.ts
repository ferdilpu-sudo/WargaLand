import { placement } from '../src/home/placement.ts'
import { route, walkable } from '../src/home/walk.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { apply } from '../src/home/transition.ts'
import { start } from '../src/home/state.ts'
import { initial, validate, spot } from '../src/home/plan.ts'

test('all orientations, setbacks and objects', () => {
  for (let turn = 0; turn < 4; turn++) {
    const p = { ...initial, turn }
    assert.notDeepEqual(spot(p, -1, 1), spot(p, 1, -1))
    validate(p)
    for (const change of [{ x: 0 }, { x: 8 }, { z: 0 }, { z: 11 }, { x: 1.5 }, { door: 3 }, { frame: 4 }])
      assert.throws(() => validate({ ...p, ...change }))
  }
})
test('recovery at each decision, no duplicate harvest or spending', () => {
  let s = start()
  const send = (action: string, value?: unknown) => {
    s = apply(JSON.parse(JSON.stringify(s)), { action, value })
  }
  send('claim', 1)
  send('edit', { ...initial, turn: 1 })
  send('confirm')
  assert.throws(() => send('edit', initial))
  send('mark')
  send('panel')
  send('ridge', 1)
  send('paint', 2)
  send('spawn')
  send('take')
  for (const n of [-1, 0, 1.5, '6', 7]) assert.throws(() => send('sell', n))
  send('sell', 4)
  send('feast', 2)
  send('goal', 'teras')
  assert.equal(s.balance, 16000)
  assert.equal(s.feast, 2)
  for (const key of ['claim', 'take', 'confirm', 'withdraw', 'sell']) assert.throws(() => send(key, 1))
})
test('skip, change plan for future, move items once', () => {
  let s = start()
  for (const [action, value] of [
    ['claim', 30],
    ['skip'],
    ['spawn'],
    ['take'],
    ['store', 6],
    ['goal', 'kebun'],
    ['withdraw', 2],
    ['deposit', 1],
    ['goal', 'teras'],
  ] as const) {
    s = apply(s, { action, value })
  }
  assert.deepEqual([s.goal, s.bag, s.chest, s.spawn], ['teras', 1, 5, true])
})
test('migration, unique lots, atomic receipt rollback and disk recovery', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pulang-sqlite-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const path = join(dir, 'save.sqlite')
  const db = new DatabaseSync(path)
  db.exec(readFileSync('migrations/0001_pulang.sql', 'utf8'))
  const insert = db.prepare('INSERT INTO residents(account,writer,state,plot) VALUES(?,?,?,?)')
  const row = JSON.stringify({ ...start(), plot: 1 })
  insert.run('a', 'a', row, 1)
  assert.throws(() => insert.run('b', 'b', row, 1))
  const update = db.prepare("UPDATE residents SET version=?,state=?,command='x', request_id='k'")
  const write = (version: number) => update.run(version, JSON.stringify({ ...start(), plot: 1, version }))
  write(1)
  assert.throws(() => write(2))
  assert.equal(db.prepare('SELECT version FROM residents').get()?.version, 1)
  db.close()
  const reopened = new DatabaseSync(path)
  const receipt = reopened.prepare('SELECT result FROM receipts WHERE account=?').get('a')
  const saved = reopened.prepare('SELECT state FROM residents WHERE account=?').get('a')
  assert.equal(receipt?.result, saved?.state)
  assert.equal(JSON.parse(saved?.state as string).plot, 1)
  reopened.close()
})

test('both doors have routes from gate to bed even at extreme setbacks', () => {
  for (const turn of [0, 1, 2, 3])
    for (const door of [1, 2]) {
      for (const x of [1, turn % 2 ? 6 : 7])
        for (const z of [1, turn % 2 ? 10 : 9]) {
          const p = validate({ ...initial, x, z, turn, door })
          const gate = { x: 0, z: 8 }
          const bed = spot(p, 0, -1)
          assert.ok(route(p, gate, bed, true).length, JSON.stringify(p))
          assert.equal(route(p, gate, bed, false).length, 0)
        }
    }
})
test('foundation and panel taps respect house rotation', () => {
  for (const turn of [0, 1, 2, 3]) {
    const s = start()
    s.plan.turn = turn
    s.stage = 'foundation'
    assert.equal(placement(s, spot(s.plan, -2, 2.5)), 'mark')
    assert.equal(placement(s, spot(s.plan, 0, 0)), null)
    s.stage = 'structure'
    assert.equal(placement(s, spot(s.plan, 0, 2.5)), 'panel')
    assert.equal(placement(s, spot(s.plan, 0, -2.5)), null)
  }
})

test('older saves can select an adult without resetting ownership or household items', () => {
  const s = start()
  delete s.avatar
  const original = { ...s, plot: 12, chest: 6, balance: 8000, stage: 'home' as const }
  const next = apply(original, { action: 'avatar', value: 'male' })
  assert.deepEqual(next, { ...original, avatar: 'male', version: 1 })
  for (const value of ['kids', 'Male', 0, null, { balance: 1 }])
    assert.throws(() => apply(next, { action: 'avatar', value }))
})
test('the bridge is the only traversable crossing of the drainage channel', () => {
  assert.ok(walkable(initial, { x: 0, z: 8 }, false))
  assert.ok(!walkable(initial, { x: 3, z: 8 }, false))
})

test('each rotated construction target advances once, without changing inventory', () => {
  for (const turn of [0, 1, 2, 3]) {
    let s = start()
    s.stage = 'foundation'
    s.plan.turn = turn
    for (const [action, points] of [
      ['mark', [[-2, 2.5], [2, 2.5], [2, -2.5], [-2, -2.5]]],
      ['panel', [[0, 2.5], [2, 0], [0, -2.5], [-2, 0]]],
    ] as const) {
      for (const [i, [x, z]] of points.entries()) {
        const target = spot(s.plan, x, z)
        assert.equal(placement(s, target), action)
        assert.throws(() => apply(s, { action, value: i + 1 }))
        s = apply(s, { action, value: i })
        assert.throws(() => apply(s, { action, value: i }))
        assert.notEqual(placement(s, target), action)
        assert.equal(s.placed, i === 3 ? undefined : i + 1)
      }
    }
    assert.equal(s.stage, 'roof')
    assert.equal(s.balance, 0)
    assert.equal(s.version, 8)
  }
})
test('assistance clears partial work', () => {
  const s = apply({ ...start(), stage: 'structure', placed: 2 }, { action: 'assist' })
  assert.equal(s.stage, 'bed')
  assert.equal(s.placed, undefined)
})
