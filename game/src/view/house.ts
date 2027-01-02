import { chestPoint } from '../home/interior.ts'
import { corners, sides } from '../home/placement.ts'
import { furniture, nextFixture } from '../home/objects.ts'
import { kit, type Kit } from './kit.ts'
import { bounds, frames, paints, issue, type Plan } from '../home/plan.ts'
import { stages, type State } from '../home/state.ts'
const wood = 0x824323
function walls(k: Kit, p: Plan, color: number, open: boolean) {
  const { box } = k
  box(color, 0, 1.44, -2.43, 4, 2.52, 0.14)
  for (const side of [-1, 1]) {
    const h = open ? 0.38 : 2.52
    box(color, side * 1.93, 0.18 + h / 2, 0, 0.14, h, 4.85)
    box(wood, side * 1.94, 1.45, -2.43, 0.18, 2.65, 0.18)
    box(wood, side * 1.94, 0.19 + h / 2, 2.43, 0.18, h + 0.13, 0.18)
  }
  front(k, p, color, open)
}
function front({ box }: Kit, p: Plan, color: number, open: boolean) {
  const f = frames[p.frame], x = p.door - 1.5
  if (open) return box(f, x, 0.216, 2.36, 1, 0.025, 0.28)
  box(color, 0, 2.46, 2.43, 4, 0.47, 0.14)
  for (const side of [-1, 1]) {
    const edge = x + side * 0.5,
      w = 2 - side * edge
    box(color, edge + (side * w) / 2, 1.21, 2.43, w, 2.05, 0.14)
    const wx = side * 1.43
    box(f, wx, 1.58, 2.53, 0.83, 1.19, 0.1)
    box(0x72b7bc, wx, 1.58, 2.6, 0.68, 1, 0.05)
    box(wood, wx, 1.58, 2.65, 0.05, 1, 0.04)
    box(wood, wx, 1.64, 2.65, 0.72, 0.055, 0.04)
    box(wood, wx, 1, 2.6, 0.97, 0.09, 0.21)
  }
  box(f, x, 1.23, 2.52, 1.06, 2.16, 0.12)
  box(0xae6034, x, 1.18, 2.6, 0.88, 1.98, 0.05)
  box(0xffcc60, x + 0.29, 1.17, 2.65, 0.08, 0.08, 0.06)
}
function roof({ box }: Kit, ridge: number) {
  const run = ridge ? 2.89 : 2.39,
    length = ridge ? 4.85 : 5.85
  const angle = Math.atan(1.43 / run)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12
      const x = s * t * run,
        y = 4.19 - 1.43 * t
      box(
        i % 2 ? 0xc44f28 : 0xd25c30,
        ridge ? 0 : x,
        y,
        ridge ? x : 0,
        run / Math.cos(angle) / 12 + 0.036,
        0.14,
        length,
        -s * angle,
        (-ridge * Math.PI) / 2,
      )
    }
    box(
      wood,
      ridge ? 0 : s * run,
      2.65,
      ridge ? s * run : 0,
      0.15,
      0.17,
      length + 0.08,
      0,
      (-ridge * Math.PI) / 2,
    )
    for (let i = 0; i < 11; i++)
      box(
        0xebb778,
        ridge ? s * 1.94 : 0,
        2.75 + i * 0.12,
        ridge ? 0 : s * 2.44,
        (1 - i / 11) * (run * 2 - 0.48),
        0.13,
        0.11,
        0,
        (ridge * Math.PI) / 2,
      )
  }
  box(0xa64325, 0, 4.24, 0, 0.24, 0.22, length + 0.24, 0, (ridge * Math.PI) / 2)
}
function markFixture({ box }: Kit, state: State) {
  const goal = nextFixture(state)
  if (!goal) return
  const center = furniture[goal]
  const w = goal === 'bed' ? 0.7 : goal === 'basket' ? 0.49 : 0.66
  const d = goal === 'bed' ? 1.12 : 0.49
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = center.x + a * w, z = center.z + b * d
    box(0xffcc28, x - a * 0.12, 0.24, z, 0.34, 0.07, 0.1)
    box(0xffcc28, x, 0.24, z - b * 0.12, 0.1, 0.07, 0.34)
  }
}

function furnish({ box, part }: Kit, state: State) {
  const { bed } = furniture
  const chest = chestPoint(state.plan, state.chestSlot)
  if (state.stage === 'basket') {
    const { x, z } = furniture.basket
    part('stem', 0x975329, x, 0.38, z, 0.82, 0.36, 0.82)
    for (const y of [0.31, 0.49, 0.56]) part('stem', 0xe09c45, x, y, z, 0.89, 0.05, 0.89)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      part('stem', 0xffe2a2, x + 0.18 * Math.cos(a), 0.61, z + 0.18 * Math.sin(a), 0.15, 0.38, 0.15, 0.32, a)
    }
  }
  box(wood, bed.x, 0.4, bed.z, 1.27, 0.4, 2.16)
  box(0xfff4db, bed.x, 0.67, bed.z, 1.22, 0.16, 2.12)
  box(0x2a9f95, bed.x, 0.79, -0.9, 1.23, 0.12, 1.4)
  box(0xfffdf3, bed.x, 0.84, -1.97, 0.94, 0.19, 0.46)
  box(wood, chest.x, 0.53, chest.z, 1.16, 0.7, 0.75)
  box(0xdf9335, chest.x, 0.92, chest.z, 1.22, 0.15, 0.82)
  box(0xffd453, chest.x, 0.72, chest.z + 0.41, 0.19, 0.24, 0.04)
}
function hasRoof(step: number, previewBuild: boolean) {
  return step <= 1 || step >= 5 || (step === 4 && previewBuild)
}
function wallColor(step: number, paint: number, preview: boolean) {
  return step === 4 || (step === 5 && !preview) ? 0xd8cdb9 : paints[paint]
}
export function house(state: State, plan: Plan, inside: boolean, previewBuild = false) {
  const k = kit(),
    { cx, cz } = bounds(plan)
  const step = stages.indexOf(state.stage),
    preview = step <= 1
  const open = inside && step >= 6
  base(k, plan, step, preview, state.placed ?? 0)
  const invalid = preview && !!issue(plan)
  if (!invalid && (preview || step >= 4))
    walls(k, plan, wallColor(step, state.paint, previewBuild), open)
  if (!invalid && !open && hasRoof(step, previewBuild)) roof(k, state.ridge)
  if (open) {
    furnish(k, state)
    markFixture(k, state)
  }
  const g = k.finish()
  g.position.set(cx, 0, cz)
  g.rotation.y = (plan.turn * Math.PI) / 2
  return g
}
function base(k: Kit, plan: Plan, step: number, preview: boolean, placed: number) {
  const { box } = k
  const edge = issue(plan) ? 0xd03424 : 0xffe49a
  if (step === 2) {
    corners.forEach(({ x, z }, i) => {
      if (i < placed) {
        box(wood, x, 0.46, z, 0.18, 0.92, 0.18)
        box(0xe86931, x, 0.85, z, 0.23, 0.16, 0.23)
      } else if (i === placed) {
        box(0xffbd18, x, 0.105, z, 0.86, 0.08, 0.86)
        box(wood, x, 0.16, z, 0.28, 0.04, 0.28)
      }
    })
    for (const side of [-1, 1]) {

      box(0xfffce0, side * 2, 0.07, 0, 0.09, 0.04, 5)
      box(0xfffce0, 0, 0.07, side * 2.5, 4, 0.04, 0.09)
    }
    return
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++) {
      box(preview ? edge : 0xeab974, i - 1.5, 0.102, j - 2, 0.978, 0.2, 0.978)
    }
  box(0xb27d54, plan.door - 1.5, 0.06, 2.76, 1.16, 0.12, 0.55)
  if (step === 3) {
    const { x, z } = sides[placed]
    box(0xffbd18, x, 0.22, z, x ? 0.44 : 3.4, 0.08, x ? 4.4 : 0.44)
    if (placed >= 1) front(k, plan, 0xd8cdb9, false)
    if (placed >= 2) box(0xd8cdb9, 1.93, 1.44, 0, 0.14, 2.52, 4.85)
    if (placed >= 3) box(0xd8cdb9, 0, 1.44, -2.43, 4, 2.52, 0.14)
    for (const x of [-2, 2]) for (const z of [-2.5, 2.5]) box(wood, x, 1.43, z, 0.15, 2.86, 0.15)
  }
}
