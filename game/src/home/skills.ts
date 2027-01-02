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

export type Skill = keyof NonNullable<State['xp']>
export const skillNames = {
  farming: 'Bertani', cooking: 'Memasak', trading: 'Berdagang',
  carpentry: 'Pertukangan', exploration: 'Menjelajah',
} satisfies Record<Skill, string>
export const skillKeys = Object.keys(skillNames) as Skill[]

export function isSkill(key: State['interest']): key is Skill {
  return !!key && Object.hasOwn(skillNames, key)
}

export function skillGoal(s: State, key: Skill) {
  const count = s.xp?.[key] ?? 0
  const target = thresholds[1]
  return { label: skillNames[key] + ' tingkat 2', count, target, done: count >= target }
}
