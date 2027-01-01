import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'

// Author in bind space, then attach to the head without changing the fit.
export function hairstyle(model: T.Object3D) {
  const group = new T.Group()
  const dark = new T.MeshStandardMaterial({ color: 0x301f23, roughness: 0.52, side: T.DoubleSide })
  const light = dark.clone()
  light.color.setHex(0x493032)
  function mesh(geo: T.BufferGeometry, mat: T.Material, parent = group) {
    const o = new T.Mesh(geo, mat)
    parent.add(o)
    o.castShadow = o.receiveShadow = true
    return o
  }
  const cap = new T.SphereGeometry(1, 48, 20)
  const positions = cap.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const a = cap.attributes.uv.getX(i) * Math.PI * 2
    const c = Math.cos(a),
      s = Math.sin(a)
    const v = 1 - cap.attributes.uv.getY(i)
    const angle = v * (1.87 - 0.83 * c + 0.055 * Math.cos(5 * a) * Math.max(0, c))
    const ridge = 1 + 0.005 * Math.cos(47 * a + angle * 3)
    positions.setXYZ(
      i,
      0.078 * s * Math.sin(angle) * ridge,
      1.55 + 0.113 * Math.cos(angle),
      0.046 + 0.106 * c * Math.sin(angle) * ridge,
    )
  }
  cap.computeVertexNormals()
  mesh(cap, dark)
  const tail = new T.Group()
  group.add(tail)
  tail.position.set(0, 1.605, -0.043)
  mesh(new T.SphereGeometry(0.034, 24, 16), dark, tail)
  const strands: T.BufferGeometry[][] = [[], []]
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      x = 0.019 * Math.sin(a),
      z = 0.017 * Math.cos(a)
    const path = new T.CatmullRomCurve3(
      [
        [x, 0, z],
        [x * 1.35, -0.021, z - 0.048],
        [x * 1.22, -0.112, z - 0.067],
        [x * 0.55 + 0.015, -0.212 + 0.019 * Math.cos(a), z * 0.5 - 0.089],
      ].map((p) => new T.Vector3(...p)),
    )
    const g = new T.TubeGeometry(path, 16, 0.012, 6, false)
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      const u = g.attributes.uv.getX(j)
      const v = new T.Vector3().fromBufferAttribute(p, j).lerp(path.getPointAt(u), u ** 5)
      p.setXYZ(j, ...v.toArray())
    }
    strands[i % 5 ? 0 : 1].push(g)
  }
  strands.forEach((parts, i) => mesh(mergeGeometries(parts), i ? light : dark, tail))
  model.getObjectByName('head')!.attach(group)
  return { group, tail }
}
