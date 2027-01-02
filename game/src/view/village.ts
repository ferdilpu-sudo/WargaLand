import { kit, type Kit } from './kit.ts'
import type { Plan } from '../home/plan.ts'
import { bounds, conflicts } from '../home/plan.ts'
import { paving } from '../home/yard.ts'
import { places } from './places.ts'
const greens = [0x7aaf43, 0x458746, 0xa8c74c, 0x43875a]
function palm({ part }: Kit, x: number, z: number, h: number) {
  part('stem', 0x9e6b42, x, h / 2, z, 0.38, h, 0.4)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = 1.06
    part(
      'leaf',
      greens[i % 4],
      x + r * Math.cos(a),
      h + 0.32 * Math.sin(i * 3),
      z - r * Math.sin(a),
      3,
      0.42,
      1.05,
      Math.sin(i * 2) * 0.44,
      a,
    )
  }
  for (let i = 0; i < 3; i++)
    part('fruit', 0xc99236, x + 0.23 * Math.cos(i * 2), h - 0.32, z + 0.23 * Math.sin(i * 2), 0.4, 0.5, 0.4)
}
function shop(k: Kit, x: number, z: number) {
  const { box, part } = k
  box(0xffe1ac, x, 1.46, z, 6, 3, 5)
  part('roof', 0xa14624, x, 4, z, 7.3, 2.26, 6.4)
  for (const i of [-2, 0, 2]) {
    box(0x75432b, x + i, 1.27, z + 2.52, 1.21, 2.27, 0.13)
    if (i) box(0x639e9e, x + i, 1.55, z + 2.6, 1, 1.36, 0.1)
  }
  for (let n = 0; n < 12; n++)
    box(n % 2 ? 0xe78442 : 0xffebae, x - 2.75 + n * 0.5, 2.59, z + 3.17, 0.51, 0.16, 1.4, 0, 0, 0.23)
}
function fence(k: Kit, x: number, z: number, count: number, side: boolean) {
  const { box } = k
  for (let j = 0; j <= count; j++) {
    box(0xe6bc7f, x + (side ? 0 : j), 0.42, z + (side ? j : 0), 0.15, 0.84, 0.15)
  }
  for (const h of [0.28, 0.63])
    box(
      0xb57b47,
      x + (side ? 0 : count / 2),
      h,
      z + (side ? count / 2 : 0),
      side ? 0.11 : count,
      0.13,
      side ? count : 0.11,
    )
}
export function village() {
  const k = kit(),
    scenery = kit(),
    { box } = k
  box(0x87b354, 0, -0.32, 0, 100, 0.5, 92)
  box(0xb3cc68, 0, -0.044, 0, 12, 0.088, 16)
  for (let i = -3; i <= 3; i++) {
    const z = i * 24 + 11
    box(0xc49b72, 0, -0.036, z, 100, 0.065, 5)
    box(0x69a9a8, 0, -0.015, z - 2.77, 100, 0.07, 0.49)
    for (const x of [-31, -18, -10, 11, 22, 35]) if (Math.abs(i) === 1) shop(scenery, x, z - 7)
  }
  places(scenery)
  shop(scenery, 31, 4)
  for (let i = -5; i <= 5; i++) box(0xc99155, i * 0.36, 0.065, 8.24, 0.32, 0.13, 1.25)
  for (const x of [-6, 6]) fence(k, x, -8, 16, true)
  fence(k, -6, -8, 12, false)
  for (const x of [-6, 2]) fence(k, x, 8, 4, false)
  for (const [x, z, h] of [
    [-6.6, 3, 5.1],
    [6.6, -5, 5.6],
    [-6.6, -6, 4.3],
    [7.2, 1.5, 5.7],
  ])
    palm(scenery, x, z, h)
  plants(k)
  const area = k.finish(),
    surrounding = scenery.finish()
  area.add(surrounding)
  return Object.assign(area, { surrounding })
}
function plants({ part }: Kit) {
  let seed = 170764
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 500; i++) {
    const x = 80 * random() - 40,
      z = 56 * random() - 34
    if ((Math.abs(x) < 6.4 && z > -8) || Math.abs(z - 11) < 3 || Math.abs(z + 13) < 3) continue
    const h = 1 + random() * 4
    // Keep the street fronts clear, and the trees before the camera low.
    if (Math.abs(x) < 35 && ((z > 0 && z < 14) || (z > 13 && z < 21 && h > 1.6))) continue
    part('stem', 0x895431, x, h * 0.35, z, 0.46, h * 0.7, 0.46)
    part('fruit', greens[i % 4], x, h * 0.81, z, h * 0.85, h, h * 0.92)
  }
  for (let i = 0; i < 150; i++) {
    const x = (i % 2 ? 1 : -1) * (5.48 + random() * 0.45),
      z = random() * 15 - 7.5
    part('fruit', greens[i % 4], x, 0.24, z, 0.62, 0.64, 0.68)
    part('leaf', i % 3 ? 0xffca42 : 0xff7457, x, 0.52, z, 0.17, 0.2, 0.17)
  }
}
export function yard(p: Plan, editing: boolean) {
  const { box, finish } = kit()
  const { cx, cz, w } = bounds(p)
  if (editing) {
    for (const { x, z } of conflicts(p)) {
      for (const offset of [-0.24, 0, 0.24])
        box(0xfff3b0, x - 5.5 + offset, 0.215, z - 7.5, 0.102, 0.025, 0.84, 0, 0.38)
    }
    for (let i = -8; i <= 8; i++) box(0xf6f5ce, 0, 0.011, i, 12, 0.012, 0.023)
    for (let i = -6; i <= 6; i++) box(0xf6f5ce, i, 0.011, 0, 0.023, 0.012, 16)
  }
  function path(x: number, z: number, x2: number, z2: number) {
    const n = Math.ceil(Math.hypot(x2 - x, z2 - z) / 0.86)
    for (let i = 0; i < n; i++)
      box(0xeed2a0, x + ((x2 - x) * i) / n, 0.03, z + ((z2 - z) * i) / n, 0.73, 0.055, 0.72)
  }
  const points = paving(p)
  points.slice(1).forEach((to, i) => path(points[i].x, points[i].z, to.x, to.z))
  box(0xeed2a0, 0, 0.03, 7.38, 0.8, 0.055, 0.8)
  if (editing) box(0xd5bd76, cx, 0.015, cz, w, 0.02, 9 - w)
  return finish()
}
