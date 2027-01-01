import assert from 'node:assert/strict'
import { test } from 'node:test'
import { district, examples } from '../src/view/district.ts'
import { validate, bounds } from '../src/home/plan.ts'
import { address } from '../src/home/state.ts'
import { characterDetail } from '../src/view/detail.ts'
import { BufferGeometry, Mesh } from 'three'

test('30 addresses have distinct lots, legal core houses and roofs in the rendered geometry', () => {
  assert.equal(new Set(examples.map((l) => address(l.id))).size, 30)
  const { geometry, material } = district()
  const position = geometry.getAttribute('position')
  const index = geometry.getIndex()!
  const ridges = new Set<string>()
  for (let j = 0; j < index.count; j++) {
    const i = index.getX(j)
    assert.ok(i < position.count)
    if (position.getY(i) > 4.19 && position.getY(i) < 4.21) {
      ridges.add([Math.round(position.getX(i)), position.getZ(i)].join(','))
    }
  }
  for (const l of examples) {
    const { cx, cz } = bounds(validate(l.plan))
    const x = l.x + cx
    for (const dz of [-3, 3]) assert.ok(ridges.has([x, l.z + cz + dz].join(',')), address(l.id))
    for (const other of examples) {
      if (l !== other) assert.ok(Math.abs(l.x - other.x) >= 12 || Math.abs(l.z - other.z) >= 16)
    }
  }
  assert.equal(ridges.size, 60)
  geometry.dispose()
  material.dispose()
})

test('zoom restores the original triangles without allocating a second rig', () => {
  const g = new BufferGeometry()
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.userData.farIndices = Buffer.from([0, 0, 1, 0, 3, 0]).toString('base64')
  const mesh = new Mesh(g)
  const setDetail = characterDetail(mesh)
  const buffer = g.index
  for (let i = 0; i < 3; i++) {
    setDetail(false)
    assert.deepEqual(g.drawRange, { start: 6, count: 3 })
    assert.deepEqual(Array.from(g.index!.array.slice(6)), [0, 1, 3])
    setDetail(true)
    assert.deepEqual(g.drawRange, { start: 0, count: 6 })
    assert.equal(g.index, buffer)
  }
  g.dispose()
  for (const mat of [mesh.material].flat()) mat.dispose()
})
