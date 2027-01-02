import { splitValue } from './harvest.ts'
import type { State, Command } from '../home/state.ts'
export function actionFor(key: string, state: State, plot: number): Command | undefined {
  if (key === 'split') return { action: 'split', value: splitValue(state.bag) }
  if (key === 'placeOne')
    return { action: state.stage === 'foundation' ? 'mark' : 'panel', value: state.placed ?? 0 }
  const actions: Record<string, unknown> = {
    claim: plot,
    spawn: null,
    take: null,
    confirm: null,
    skip: null,
    assist: null,
    mark: null,
    panel: null,
    sell: state.bag,
    store: state.bag,
    feast: 2,
    deposit: 1,
    withdraw: 1,
    till: null,
  }
  if (Object.hasOwn(actions, key)) return { action: key, value: actions[key] }
  const bed = /^(plant|water|harvest)(\d|All)$/.exec(key)
  if (bed) return { action: bed[1], value: bed[2] === 'All' ? null : Number(bed[2]) }
  if (key === 'four') return { action: 'sell', value: 4 }
  if (key === 'teras' || key === 'kebun') return { action: 'goal', value: key }
  if (/^(ridge|paint)\d$/.test(key)) return { action: key.slice(0, -1), value: Number(key.at(-1)) }
}
