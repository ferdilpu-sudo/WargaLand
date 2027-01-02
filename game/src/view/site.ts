import { kit, type Kit } from './kit.ts'
import { paving, site, type Area, type Goal } from '../home/yard.ts'
import type { Plan } from '../home/plan.ts'
import { statuses, type Status } from '../home/garden.ts'
import type { State } from '../home/state.ts'

// Four stakes joined by string mark the chosen area until it is built.
export function marker({ box }: Kit, { x, z, w, d }: Area) {
  const left = x - 6,
    back = z - 8
  for (const px of [left, left + w])
    for (const pz of [back, back + d]) {
      box(0x824323, px, 0.3, pz, 0.12, 0.6, 0.12)
      box(0xffbd18, px, 0.58, pz, 0.17, 0.12, 0.17)
    }
  for (const pz of [back, back + d]) box(0xffbd18, left + w / 2, 0.42, pz, w, 0.05, 0.05)
  for (const px of [left, left + w]) box(0xffbd18, px, 0.42, back + d / 2, 0.05, 0.05, d)
}

// Pak Harjo's gift stands in the front strip, on the side without paving.
export function keepsake(s: State) {
  const k = kit()
  const x = paving(s.plan)[1].x > 0 ? -4 : 4
  const z = 6.5
  if (s.harjo?.gift === 'pot') {
    k.part('stem', 0xb5552e, x, 0.25, z, 0.5, 0.4, 0.5)
    for (const turn of [0, 1.3, 2.6]) k.part('leaf', 0x5f9a3c, x, 0.68, z, 0.7, 0.3, 0.3, 0.3, turn)
    for (const side of [-0.16, 0.16]) k.part('fruit', 0xf3a5b8, x + side, 0.88, z + side / 2, 0.17, 0.17, 0.17)
  } else {
    k.box(0xb9793f, x, 0.72, z, 1.5, 0.1, 0.7)
    for (const px of [-0.62, 0.62]) for (const pz of [-0.25, 0.25]) k.box(0x7c4a26, x + px, 0.35, z + pz, 0.1, 0.7, 0.1)
    for (const px of [-0.4, 0, 0.4]) k.part('stem', 0xffe2a2, x + px, 0.84, z, 0.14, 0.42, 0.14, 1.5)
  }
  return k.finish()
}

function cells({ x, z, w, d }: Area, draw: (x: number, z: number) => void) {
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) draw(x + i - 5.5, z + j - 7.5)
}

// Dark soil is wet. Ripe plants are tall and show the roots at the base.
function bed(k: Kit, x: number, z: number, status: Status) {
  k.box(status === 'dry' || status === 'empty' ? 0xa87448 : 0x7a4a2b, x, 0.09, z, 0.86, 0.16, 0.86)
  if (status === 'empty') return
  const size = { dry: 0.35, growing: 0.6, ripe: 1 }[status]
  k.part('stem', 0x5b8f3a, x, 0.15 + 0.25 * size, z, 0.12, 0.5 * size, 0.12)
  for (const turn of [0, 1.1, 2.2])
    k.part('leaf', 0x7aaf43, x, 0.16 + 0.5 * size, z, 0.8 * size, 0.12, 0.24, 0.2, turn)
  if (status === 'ripe')
    for (const side of [-1, 1]) k.part('stem', 0xffe2a2, x + side * 0.2, 0.2, z + 0.22, 0.14, 0.34, 0.14, 1.2, side)
}

export function gardenBeds(s: State, at: number) {
  const k = kit()
  const list = statuses(s, at)
  let i = 0
  cells(site(s.plan, 'kebun'), (x, z) => bed(k, x, z, list[i++]))
  return k.finish()
}

function preview(k: Kit, area: Area, goal: Goal) {
  cells(area, (x, z) => {
    if (goal === 'teras') return k.box(0xe2a15f, x, 0.08, z, 0.94, 0.14, 0.94)
    bed(k, x, z, 'ripe')
  })
}

export function plannedSite(p: Plan, goal: Goal, detailed: boolean) {
  const k = kit()
  const area = site(p, goal)
  marker(k, area)
  if (detailed) preview(k, area, goal)
  return k.finish()
}
