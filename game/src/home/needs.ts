import { serve } from './meals.ts'
import { practice } from './skills.ts'
import { check } from './plan.ts'
import type { Needs, State } from './state.ts'

export const meters = ['fed', 'energy', 'clean', 'mood'] as const
export type Meter = (typeof meters)[number]
// Below the first line suggest a remedy. Below the second the effect applies.
export const suggest = 40
export const low = 25
export const restTime = 20
// Longer gaps mean the resident stood still or left, so they stop counting.
const activeGap = 60

const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 100) / 100
const change = (n: Needs, meter: Meter, amount: number) => (n[meter] = clamp(n[meter] + amount))
export const fresh = (at: number): Needs => ({ fed: 80, energy: 80, clean: 80, mood: 80, at })
export const needsOf = (s: State, at: number) => s.needs ?? fresh(at)

// Runs before every action at home.
export function passTime(s: State, at: number) {
  s.needs ??= fresh(at)
  const gap = at - s.needs.at
  if (gap <= 0) return
  // The first action after an idle interval starts a new active window.
  if (gap <= activeGap) change(s.needs, 'fed', (-2 * gap) / 60)
  s.needs.at = at
}

// Work is charged from the condition before it starts. Garden beds tended in one go are one job.
export function labor(s: State, job: string, { heavy = false, mud = 0, together = false, hungry = s.needs!.fed < low }, at: number) {
  const n = s.needs!
  if (heavy) change(n, 'energy', -8 - (hungry ? 2 : 0))
  if (mud) change(n, 'clean', -mud)
  const same = n.job === job
  const continued = same && together && at - (n.worked ?? 0) <= activeGap
  if (!continued) {
    n.streak = same ? (n.streak ?? 1) + 1 : 1
    if (n.streak >= 3) change(n, 'mood', -6)
  }
  n.job = job
  n.worked = at
}

// Heavy work of 40 seconds takes 46 when energy is low.
export const duration = (s: State, seconds: number, at: number) =>
  needsOf(s, at).energy < low ? Math.ceil((seconds * 115) / 100) : seconds

const cares = ['cook', 'rest', 'wake', 'wash', 'aid']
export const isCare = (action: string) => cares.includes(action)

export function care(s: State, action: string, value: unknown, at: number) {
  const n = s.needs!
  switch (action) {
    case 'cook': {
      check(s.chest + s.bag >= 2, 'Memasak perlu dua singkong di peti atau tas.')
      serve(s, 'cook', value)
      const stored = Math.min(2, s.chest)
      s.chest -= stored
      s.bag -= 2 - stored
      change(n, 'fed', 45)
      practice(s, 'cooking', 'active')
      return
    }
    case 'rest':
      s.resting = at + restTime
      return
    case 'wake':
      check(s.resting && at >= s.resting, 'Istirahatmu belum selesai.')
      delete s.resting
      change(n, 'energy', 50)
      return
    case 'wash':
      change(n, 'clean', 65)
      return
    default: {
      // The village hall is always open and free, up to the suggestion line.
      const meter = meters.find((m) => m === value)
      check(meter && n[meter] < suggest, 'Balai membantu kondisi di bawah 40.')
      n[meter] = suggest
    }
  }
}
