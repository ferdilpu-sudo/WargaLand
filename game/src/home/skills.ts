import type { State } from './state.ts'

// Keep the two rewards in sync with seller settlement in migration 0010.
export const rewards = { active: 10, scheduled: 3 }
export const thresholds = [0, 50, 150, 350, 700] as const

export function practice(s: State, skill: keyof NonNullable<State['xp']>, mode: keyof typeof rewards) {
  const xp = (s.xp ??= {})
  xp[skill] = (xp[skill] ?? 0) + rewards[mode]
}

export function rank(xp = 0) {
  const level = thresholds.filter((t) => t <= xp).length
  const floor = thresholds[level - 1]
  const next = thresholds[level]
  return { xp, level, floor, next }
}
