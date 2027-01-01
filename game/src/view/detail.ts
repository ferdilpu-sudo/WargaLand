import * as T from 'three'

export function characterDetail(model: T.Object3D) {
  const ranges: { geometry: T.BufferGeometry; near: number; far: number }[] = []
  const fine: T.Mesh[] = []
  model.traverse((object) => {
    if (!(object instanceof T.Mesh)) return
    const geometry = object.geometry as T.BufferGeometry
    const { farIndices, closeOnly } = geometry.userData
    if (closeOnly) fine.push(object)
    if (!farIndices || !geometry.index) return
    const bytes = Uint8Array.from(atob(farIndices), (c) => c.charCodeAt(0))
    const view = new DataView(bytes.buffer)
    const near = geometry.index.count,
      far = bytes.length / 2
    const indices = new Uint16Array(near + far)
    indices.set(geometry.index.array)
    for (let i = 0; i < far; i++) indices[near + i] = view.getUint16(i * 2, true)
    geometry.setIndex(new T.BufferAttribute(indices, 1))
    geometry.setDrawRange(0, near)
    ranges.push({ geometry, near, far })
  })
  let close = true
  return function detail(high: boolean) {
    if (close === high) return
    close = high
    for (const obj of fine) obj.visible = high
    for (const { geometry, near, far } of ranges) geometry.setDrawRange(high ? 0 : near, high ? near : far)
  }
}
