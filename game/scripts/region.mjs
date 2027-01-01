// Keep the original atlas triangles and vertex colours around Tejakula.
// The central pad is reserved for the street-level player plots.
export function neighborhood(doc, block, read, [east, up, south]) {
  const vertices = []
  for (const mesh of doc.meshes.filter((m) =>
    ['Jalan', 'Permukiman', 'Kelapa', 'Pepohonan', 'Sungai'].includes(m.name),
  )) {
    const t = mesh.primitives[0],
      positions = read(t.attributes.POSITION)
    const colors = block(doc.accessors[t.attributes.COLOR_0].bufferView)
    const raw = block(doc.accessors[t.indices].bufferView)
    const indices = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4)
    for (let j = 0; j < indices.length; j += 3) {
      const first = indices[j] * 3
      const distance = Math.hypot(positions[first] - east, positions[first + 2] - south)
      if (distance > 1450 || distance < 230) continue
      for (const index of indices.subarray(j, j + 3)) {
        vertices.push(
          positions[index * 3] - east,
          positions[index * 3 + 1] - up,
          positions[index * 3 + 2] - south,
          colors[index * 4] / 255,
          colors[index * 4 + 1] / 255,
          colors[index * 4 + 2] / 255,
        )
      }
    }
  }
  return Buffer.from(new Float32Array(vertices).buffer)
}
