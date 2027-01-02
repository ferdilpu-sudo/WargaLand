import { check, integer, spot, type Plan } from './plan.ts'
import { route, type Point } from './walk.ts'
import type { State } from './state.ts'

export const positions = ['Sudut kanan belakang', 'Tengah dinding kanan', 'Dekat ujung kasur', 'Sisi kasur', 'Tengah lorong', 'Depan pintu']

// All coordinates are local to the 4 × 5 core. Only the installed position is used in the world.
export function chestPoint(plan: Plan, index = 0): Point {
  if (index === 5) return { x: plan.door - 1.5, z: 2 }
  if (index === 4) return { x: 0, z: 0.6 }
  if (index === 3) return { x: -1.23, z: -1.2 }
  return { x: 1.23, z: [-1.7, -1.15, -0.6][index] }
}

export function chestConflict(plan: Plan, index: number) {
  const { x, z } = chestPoint(plan, index)
  if (Math.abs(x - (plan.door - 1.5)) < 1.11 && z + 0.41 > 1.5) return 'Peti menutup bukaan pintu.'
  if (x - 0.61 < -0.59 && z - 0.41 < -0.14) return 'Peti bertumpuk dengan kasur.'
  if (Math.abs(x) - 0.61 < 0.5) return 'Sisakan lorong selebar satu meter ke titik pulang.'
  const entry = spot(plan, plan.door - 1.5, 2)
  const approach = spot(plan, 0.5, Math.round(z * 2) / 2)
  if (!route(plan, entry, approach, true).length)
    return 'Sisi peti tidak dapat dijangkau.'
}

export function arrange(s: State, action: string, value: unknown) {
  if (action === 'discardChest') {
    delete s.chestDraft
    return
  }
  const index = integer(value, positions.length - 1)
  if (action === 'draftChest') {
    s.chestDraft = index
    return
  }
  check(action === 'moveChest' && s.chestDraft === index && index !== (s.chestSlot ?? 0), 'Periksa draf peti.')
  check(!s.job && !s.resting, 'Selesaikan tugas atau istirahat dahulu.')
  const reason = chestConflict(s.plan, index)
  check(!reason, reason)
  s.chestSlot = index
  delete s.chestDraft
}
