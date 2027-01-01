import * as T from 'three'
type Shape = 'box' | 'leaf' | 'stem' | 'roof' | 'fruit'
const forms = {
  box: () => new T.BoxGeometry(),
  leaf: () => new T.IcosahedronGeometry(0.5, 0),
  stem: () => new T.CylinderGeometry(0.41, 0.5, 1, 8),
  fruit: () => new T.DodecahedronGeometry(0.5, 0),
  roof: () => new T.CylinderGeometry(0.03, 0.71, 1, 4).rotateY(Math.PI / 4),
}
export function kit() {
  const batches = new Map<Shape, { matrix: T.Matrix4; color: number }[]>()
  const dummy = new T.Object3D()
  function part(
    shape: Shape,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape)!.push({ matrix: dummy.matrix.clone(), color })
  }
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    part('box', color, x, y, z, w, h, d, rz, ry, rx)
  }
  function finish() {
    const group = new T.Group()
    const mat = new T.MeshStandardMaterial({ roughness: 0.89, flatShading: true })
    for (const [shape, array] of batches) {
      const obj = new T.InstancedMesh(forms[shape](), mat, array.length)
      obj.castShadow = obj.receiveShadow = true
      array.forEach(({ color, matrix }, i) => {
        obj.setMatrixAt(i, matrix)
        obj.setColorAt(i, new T.Color(color))
      })
      group.add(obj)
    }
    return group
  }
  return { part, box, finish }
}
export type Kit = ReturnType<typeof kit>
export function dispose(group: T.Object3D) {
  const materials = new Set<T.Material>()
  group.traverse((o) => {
    if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
    if (o instanceof T.InstancedMesh) o.dispose()
    if (!(o instanceof T.Mesh)) return
    o.geometry.dispose()
    for (const m of [o.material].flat()) materials.add(m)
  })
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof T.Texture) v.dispose()
    m.dispose()
  }
  group.removeFromParent()
}
