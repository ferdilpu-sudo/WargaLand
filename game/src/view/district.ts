import * as T from 'three'
import { paints, frames, initial, bounds } from '../home/plan.ts'
import { terrace, kioskX } from '../home/yard.ts'
import { offset, type Exterior } from '../home/street.ts'

// Read-only examples. No address is claimed or populated in the save.
export const examples = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  ridge: 0,
  ...offset(i + 1),
  plan: { ...initial, x: 3 + ((i * 7) % 3), z: 3 + ((i * 7) % 5), frame: i % 3, door: 1 + (i % 2) },
  paint: paints[(i * 7 + Math.floor(i / 3)) % 3],
}))
type Point = [number, number, number]
type Face = (color: number, ...points: Point[]) => void
type Pad = (color: number, x: number, z: number, w: number, d: number, y?: number) => void

// One static, indexed mesh with pre-lit colours for the aerial LOD.
function batch() {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const face: Face = (color, ...points) => {
    const index = positions.length / 3
    for (const p of points) {
      positions.push(...p)
      colors.push(color >> 16, (color >> 8) & 255, color & 255)
    }
    indices.push(index, index + 1, index + 2)
    if (points.length === 4) indices.push(index, index + 2, index + 3)
  }
  const pad: Pad = (color, x, z, w, d, y = 0) => {
    const a = w / 2,
      b = d / 2
    face(color, [x - a, y, z - b], [x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b])
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
    g.setIndex(indices)
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      vertexShader:
        'varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}',
    })
    return new T.Mesh(g, m)
  }
  return { face, pad, finish }
}
function cottage(k: ReturnType<typeof batch>, lot: (typeof examples)[number]) {
  const { cx, cz } = bounds(lot.plan)
  const x = lot.x + cx,
    z = lot.z + cz
  const rotate =
    (angle: number): Face =>
    (color, ...vertices) => {
      const c = Math.cos(angle),
        s = Math.sin(angle)
      k.face(
        color,
        ...vertices.map(([a, h, b]): Point => [
          x + (a - x) * c + (b - z) * s,
          h,
          z + (b - z) * c - (a - x) * s,
        ]),
      )
    }
  const face = rotate((lot.plan.turn * Math.PI) / 2)
  const pad: Pad = (color, a, b, w, d, h = 0) =>
    face(
      color,
      [a - w / 2, h, b - d / 2],
      [a - w / 2, h, b + d / 2],
      [a + w / 2, h, b + d / 2],
      [a + w / 2, h, b - d / 2],
    )
  drawHouse(face, pad, lot)
  if ((lot as Partial<Exterior>).terrace) porch(k, lot)
}
function porch({ pad }: ReturnType<typeof batch>, lot: (typeof examples)[number]) {
  const { x, z, w, d } = terrace(lot.plan)
  const at = [lot.x + x + w / 2 - 6, lot.z + z + d / 2 - 8] as const
  pad(0xe2a15f, ...at, w, d, 0.16)
  pad(0xd2622f, ...at, w, d, 2.4)
}
function drawHouse(face: Face, pad: Pad, lot: (typeof examples)[number]) {
  const { cx, cz } = bounds(lot.plan)
  const x = lot.x + cx,
    z = lot.z + cz,
    h = 2.7
  const front = z + 2.5,
    back = z - 2.5
  const left = x - 2,
    right = x + 2
  const shade = new T.Color(lot.paint).multiplyScalar(0.56).getHex()
  pad(0x719548, x + 0.8, z - 0.6, 5.8, 6.5, 0.04)
  const door = x + lot.plan.door - 1.5
  if (!lot.plan.turn) pad(0xefd396, door, (front + lot.z + 8) / 2, 1.1, lot.z + 8 - front, 0.06)
  for (const a of [front, back]) {
    face(lot.paint, [left, 0, a], [right, 0, a], [right, h, a], [left, h, a])
    face(0xdfa465, [left, h, a], [right, h, a], [x, 4.1, a])
  }
  for (const a of [left, right]) {
    face(shade, [a, 0, front], [a, 0, back], [a, h, back], [a, h, front])
    const e = a + (a - x) * 0.2
    face(
      a === left ? 0xef7941 : 0xb74925,
      [e, h, back - 0.4],
      [e, h, front + 0.4],
      [x, 4.18, front + 0.4],
      [x, 4.18, back - 0.4],
    )
  }
  pad(0x993e24, x, z, 0.24, 6, 4.2)
  for (const dx of [-1.45, 1.45, door - x]) {
    const b = x + dx,
      y = b === door ? 0 : 0.93,
      f = front + 0.025
    face(
      b === door ? 0x864123 : frames[lot.plan.frame],
      [b - 0.4, y, f],
      [b + 0.4, y, f],
      [b + 0.4, 2.15, f],
      [b - 0.4, 2.15, f],
    )
  }
}
function tree({ face, pad }: ReturnType<typeof batch>, x: number, z: number, r: number) {
  pad(0x659040, x + 0.6, z - 0.4, r * 2, 2 * r, 0.07)
  const base: Point[] = [
    [x - r, 1, z],
    [x, 1, z + r],
    [x + r, 1, z],
    [x, 1, z - r],
  ]
  const colors = [0x70a941, 0x459250, 0x296951, 0x428244]
  for (let i = 0; i < 4; i++) {
    const a = base[i],
      b = base[(i + 1) % 4]
    face(colors[i], a, b, [x, 1 + r * 1.8, z])
    face(0x276345, b, a, [x, 0, z])
  }
}
function kiosk(k: ReturnType<typeof batch>, x: number, z: number, open: boolean) {
  const panel = (c: number, left: number, right: number, low: number, high: number, depth = 0) =>
    k.face(
      c,
      [x + left, low, z + depth],
      [x + right, low, z + depth],
      [x + right, high, z + depth],
      [x + left, high, z + depth],
    )
  for (const dx of [-1, 1]) panel(0x794121, dx - 0.06, dx + 0.06, 0, 2)
  panel(0x9c5932, -1, 1, 0, 0.82)
  k.pad(0xffd187, x, z, 2.3, 1, 0.83)
  const tint = open ? 0x008269 : 0x80574c
  if (open) {
    for (const dx of [-0.6, -0.2, 0.2, 0.6]) panel(0xffb21e, dx - 0.15, dx + 0.15, 0.84, 1.25)
  } else panel(tint, -1, 1, 0.84, 1.94)
  for (let i = -3; i <= 3; i++) {
    const color = i % 2 ? tint : 0xfff0ca
    k.pad(color, x + i * 0.36, z, 0.36, 1.4, 2)
    panel(color, i * 0.36 - 0.18, i * 0.36 + 0.18, 1.76, 2, 0.7)
  }
}

export function district(homes?: Exterior[]) {
  const lots = homes?.map((home) => ({ ...home, ...offset(home.id), paint: paints[home.paint] })) ?? examples
  const k = batch()
  k.pad(0x89b454, 0, 0, 700, 700, -0.2)
  for (const z of [-24, 0, 24]) {
    k.pad(0x54acaf, 0, z + 8.35, 150, 0.7, 0)
    k.pad(0xce9461, 0, z + 11, 150, 4.4, 0)
  }
  for (const x of [-73, 73]) k.pad(0xcd935e, x, 0, 4, 80, 0.02)
  for (const lot of lots) {
    const { x, z, plan, id } = lot
    k.pad(id % 2 ? 0xb6cd67 : 0xa8c860, x, z, 12, 16, 0.02)
    k.pad(0xb47340, x + bounds(plan).cx + plan.door - 1.5, z + 8.4, 1.7, 1, 0.08)
    cottage(k, lot)
    if ('chips' in lot && lot.chips) kiosk(k, x + kioskX(plan), z + 7, lot.chips === 'open')
    tree(k, x - 4.5, z + 4.6, 1.35)
    tree(k, x + 4.6, z - 5, 1.6)
    k.pad(0x447752, x, z - 7.6, 11.8, 0.6, 0.13)
  }
  for (let i = 0; i < 54; i++) tree(k, (i % 27) * 6 - 78, (i % 4) + (i < 27 ? -39 : 40), 2 + (i % 3))
  return k.finish()
}
