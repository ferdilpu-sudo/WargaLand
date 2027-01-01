import * as T from 'three'
type Site = { site: { position: number[] }; span: number }
export function offset(id: number) {
  return { x: (((id - 1) % 10) - 4.5) * 14, z: (Math.floor((id - 1) / 10) - 1) * 24 }
}
export async function atlas() {
  const [meta, buffer, map, region] = await Promise.all([
    fetch('/site.json').then((r) => r.json() as Promise<Site>),
    fetch('/tejakula.bin').then((r) => r.arrayBuffer()),
    new T.TextureLoader().loadAsync('/bali.jpg'),
    fetch('/region.bin').then((r) => r.arrayBuffer()),
  ])
  const data = new Float32Array(buffer)
  const [east, up, south] = meta.site.position
  const geometry = new T.PlaneGeometry(1, 1, meta.span * 2, meta.span * 2)
  const { position, uv } = geometry.attributes
  const heights = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, data[i * 5] - east, 0, data[i * 5 + 2] - south)
    heights[i] = data[i * 5 + 1] - up
    uv.setXY(i, data[i * 5 + 3], data[i * 5 + 4])
  }
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: 1 }))
  const detail = new T.BufferGeometry()
  const vertices = new T.InterleavedBuffer(new Float32Array(region), 6)
  detail.setAttribute('position', new T.InterleavedBufferAttribute(vertices, 3, 0))
  detail.setAttribute('color', new T.InterleavedBufferAttribute(vertices, 3, 3))
  const town = new T.Mesh(detail, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.add(town)
  let active = 0
  function center(id: number) {
    if (active === id) return
    active = id
    const { x, z } = offset(id)
    mesh.position.set(-x, 0, -z)
    for (let i = 0; i < position.count; i++) {
      const r = Math.hypot(position.getX(i) - x, position.getZ(i) - z)
      position.setY(i, -0.2 + heights[i] * T.MathUtils.smoothstep(r, 81, 150))
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return { mesh, center, town }
}
