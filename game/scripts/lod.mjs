import { MeshoptSimplifier } from 'meshoptimizer'

// Keep the valid near mesh as the GLB default. A second index list reuses its
// skin, UVs and positions, so camera zoom does not trigger a download or rig swap.
export function addDistanceIndices(root) {
  let count = 0
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      if (/^Eye/i.test(mesh.getName())) {
        primitive.setExtras({ ...primitive.getExtras(), closeOnly: true })
        continue
      }
      const vertices = primitive.getAttribute('POSITION').getArray()
      const indices = primitive.getIndices().getArray()
      if (vertices.length / 3 > 65535) throw Error('Distance mesh exceeds Uint16')
      const target = Math.max(36, Math.floor((indices.length * 0.14) / 3) * 3)
      const [far] = MeshoptSimplifier.simplify(Uint32Array.from(indices), vertices, 3, target, 0.035)
      if (!far.length || far.length % 3 !== 0 || far.some((i) => i >= vertices.length / 3))
        throw Error(mesh.getName())
      count += far.length / 3
      const bytes = Buffer.alloc(2 * far.length)
      far.forEach((index, i) => bytes.writeUInt16LE(index, i * 2))
      primitive.setExtras({ ...primitive.getExtras(), farIndices: bytes.toString('base64') })
    }
  }
  console.log(count, 'triangles at distance')
}
