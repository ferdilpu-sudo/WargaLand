import { routeMap } from '../src/ui/routes.ts'
import { route } from '../src/home/walk.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { start, type State } from '../src/home/state.ts'
import { apply } from '../src/home/transition.ts'
import { exterior } from '../src/home/street.ts'
import { destination, waypoint } from '../src/home/explore.ts'
import { rank } from '../src/home/skills.ts'
import { album } from '../src/ui/album.ts'

const resident = (): State => ({ ...start(), stage: 'home', spawn: true, plot: 1 })
const visit = (s: State, value: unknown, at = 0) => apply(s, { action: 'discover', value }, at)

test('only first visits award XP and persist private village times', () => {
  const first = visit(resident(), 'warung')
  const again = visit(first, 'warung', 500)
  assert.deepEqual(again.discoveries, { warung: 0 })
  assert.equal(again.xp?.exploration, 10)
  assert.match(album(again), /Warung Bu Sari · malam 00.00/)
  assert.equal('discoveries' in exterior(again)!, false)
  assert.throws(() => visit(start(), 'warung'))
  for (const invalid of ['well', 'bengkel', 'constructor', { xp: 700 }]) assert.throws(() => visit(first, invalid))
})

test('Pak Harjo shares the hall entry and follows his schedule, washing counts once', () => {
  let s = visit(visit(resident(), 'balai'), destination('harjo', 900), 900)
  assert.equal(s.xp?.exploration, 10)
  for (const hour of [18, 22, 31]) s = visit(s, destination('harjo', hour * 75), hour * 75)
  s = visit(s, destination('help', 2400), 2400)
  assert.equal(rank(s.xp?.exploration).level, 2)
  for (const at of [2500, 2600]) s = apply(s, { action: 'wash' }, at)
  assert.equal(s.discoveries?.well, 2500)
  assert.equal(s.xp?.exploration, 60)
  assert.match(album(visit(s, 'warung', 2700)), /7\/7 lokasi/)
})

test('route pins are private and shortcuts require a known destination and level two', () => {
  const s = visit(resident(), 'warung')
  assert.equal(routeMap(s, false), '')
  assert.equal(routeMap(start(), true), '')
  assert.equal(waypoint(s, 'route-warung'), undefined)
  s.xp = { exploration: 50 }
  assert.equal(waypoint(s, 'route-well'), undefined)
  assert.doesNotMatch(routeMap(s, true), /Sumur/)
  assert.match(routeMap(s, true), /route-warung/)
  for (const key of ['warung', 'home', 'balai', 'bengkel', 'board', 'ronda', 'well']) {
    s.discoveries = { [key]: 1 }
    const point = waypoint(s, 'route-' + key)!
    assert.ok(route(s.plan, { x: 0, z: 10 }, point.stand, false).length)
  }
})
