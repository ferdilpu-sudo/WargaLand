import assert from 'node:assert/strict'
import { test } from 'node:test'
import { InstancedMesh, Matrix4, Vector3 } from 'three'
import { start, type State } from '../src/home/state.ts'
import { house } from '../src/view/house.ts'
import { dispose } from '../src/view/kit.ts'

function ridgeSize(state: State, preview: boolean) {
  const building = house(state, state.plan, false, preview)
  try {
    const mesh = building.children[0] as InstancedMesh
    const matrix = new Matrix4()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      if (matrix.elements[13] > 4.2) {
        assert.ok(mesh.castShadow)
        const axis = new Vector3(0, 0, 1).applyMatrix4(matrix).sub(new Vector3().setFromMatrixPosition(matrix))
        return [Math.round(Math.abs(axis.x)), Math.round(Math.abs(axis.z))]
      }
    }
  } finally {
    dispose(building)
  }
}

test('roof preview and installed ridge share orientation and cast shadows', () => {
  for (const ridge of [0, 1]) {
    const state: State = { ...start(), stage: 'roof', ridge }
    assert.equal(ridgeSize(state, false), undefined)
    const expected = ridge ? [5, 0] : [0, 6]
    assert.deepEqual(ridgeSize(state, true), expected)
    assert.deepEqual(ridgeSize({ ...state, stage: 'finish' }, false), expected)
  }
})
