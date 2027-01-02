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
  }
  if (Object.hasOwn(actions, key)) return { action: key, value: actions[key] }
  if (key === 'four') return { action: 'sell', value: 4 }
  if (key === 'teras' || key === 'kebun') return { action: 'goal', value: key }
  if (/^(ridge|paint)\d$/.test(key)) return { action: key.slice(0, -1), value: Number(key.at(-1)) }
}
