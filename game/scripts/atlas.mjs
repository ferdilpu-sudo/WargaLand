import sharp from 'sharp'
import { neighborhood } from './region.mjs'
import fs from 'node:fs'
const root = '../ASSETS/World/Bali/'
const bytes = fs.readFileSync(root + 'Bali.glb')
const size = bytes.readUInt32LE(12)
const doc = JSON.parse(bytes.subarray(20, 20 + size))
const {
  places,
  terrainGrid: [cols, rows],
} = doc.asset.extras
const site = places.find((p) => p.name === 'Tejakula')
function block(i) {
  const v = doc.bufferViews[i],
    start = 28 + size + v.byteOffset
  return bytes.subarray(start, start + v.byteLength)
}
function read(i) {
  const b = block(doc.accessors[i].bufferView)
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4)
}
const field = new Float32Array((cols + 1) * (rows + 1) * 3)
for (const mesh of doc.meshes.filter((m) => ['DEMNAS', 'Perairan'].includes(m.name))) {
  const a = mesh.primitives[0].attributes,
    p = read(a.POSITION),
    uv = read(a.TEXCOORD_0)
  for (let i = 0; i < p.length / 3; i++) {
    const j = Math.round(uv[i * 2 + 1] * rows) * (cols + 1) + Math.round(uv[i * 2] * cols)
    field.set(p.subarray(3 * i, 3 * i + 3), 3 * j)
  }
}
const grid = [],
  span = 84
let best = Infinity,
  center = 0
for (let i = 0; i < field.length; i += 3) {
  const d = (field[i] - site.position[0]) ** 2 + (field[i + 2] - site.position[2]) ** 2
  if (d < best) {
    best = d
    center = i / 3
  }
}
const texture = sharp(block(doc.images[0].bufferView))
const { width, height } = await texture.metadata()
const left = Math.floor((((center % (cols + 1)) - span) / cols) * width)
const top = Math.floor(((Math.floor(center / (cols + 1)) - span) * height) / rows)
const crop = {
  left,
  top,
  width: Math.ceil((2 * span * width) / cols) + 2,
  height: Math.ceil((2 * span * height) / rows) + 2,
}
for (let y = -span; y <= span; y++)
  for (let x = -span; x <= span; x++) {
    const j = center + x + y * (cols + 1)
    grid.push(
      ...field.subarray(3 * j, 3 * j + 3),
      (((j % (cols + 1)) * width) / cols - left) / crop.width,
      ((Math.floor(j / (cols + 1)) * height) / rows - top) / crop.height,
    )
  }
fs.mkdirSync('public', { recursive: true })
fs.writeFileSync('public/tejakula.bin', Buffer.from(new Float32Array(grid).buffer))
await texture.extract(crop).jpeg({ quality: 94 }).toFile('public/bali.jpg')
fs.writeFileSync('public/region.bin', neighborhood(doc, block, read, site.position))
fs.writeFileSync('public/site.json', JSON.stringify({ site, span, places }))
fs.copyFileSync('../ASSETS/Female/WargaLand_Female_30.glb', 'public/warga.glb')
