import { check } from './plan.ts'
import { rank } from './skills.ts'
import type { State } from './state.ts'

import { menu, type Meals } from './menu.ts'

export const varied = (s: State) => rank(s.xp?.cooking).level >= 2

export function serve(s: State, kind: keyof Meals, value: unknown) {
  // Older commands may carry unused metadata. Only a string selects a variation.
  if (value == null || (typeof value === 'object' && !Array.isArray(value))) {
    if (s.meals) delete s.meals[kind]
    return
  }
  check(varied(s), 'Variasi hidangan perlu Memasak tingkat 2.')
  check(typeof value === 'string' && Object.hasOwn(menu[kind], value), 'Hidangan tidak tersedia.')
  s.meals = { ...s.meals, [kind]: value }
}
