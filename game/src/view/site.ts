import { kit, type Kit } from './kit.ts'
import { site, type Area, type Goal } from '../home/yard.ts'
import type { Plan } from '../home/plan.ts'
import { statuses, type Status } from '../home/garden.ts'
import type { State } from '../home/state.ts'

// Four stakes joined by string mark the chosen area until it is built.
function marker({ box }: Kit, { x, z, w, d }: Area) {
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
