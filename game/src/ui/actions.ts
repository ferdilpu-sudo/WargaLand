import { splitValue } from './harvest.ts'
import { isGarden } from '../home/garden.ts'
import { isVisit } from '../home/harjo.ts'
import { isCare } from '../home/needs.ts'
import { isTrade, stall } from '../home/warung.ts'
import { now } from '../home/clock.ts'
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
    chat: null,
    host: null,
    gift: null,
    cook: null,
    rest: null,
    wake: null,
    wash: null,
    accept: null,
    deliver: null,
    release: null,
    supply: Math.min(state.bag, stall(now()).room),
  }
  if (Object.hasOwn(actions, key)) return { action: key, value: actions[key] }
  const bed = /^(plant|water|harvest)(\d|All)$/.exec(key)
  if (bed) return { action: bed[1], value: bed[2] === 'All' ? null : Number(bed[2]) }
  if (key.startsWith('aid-')) return { action: 'aid', value: key.slice(4) }
  if (key === 'supplyOne') return { action: 'supply', value: 1 }
  if (key === 'withdrawAll') return { action: 'withdraw', value: state.chest }
  if (key === 'four') return { action: 'sell', value: 4 }
  if (key === 'teras' || key === 'kebun') return { action: 'goal', value: key }
  if (/^(ridge|paint)\d$/.test(key)) return { action: key.slice(0, -1), value: Number(key.at(-1)) }
}

// Gardening and trading continue on the same screen.
export function screenAfter(action: string, screen: string) {
  if (isGarden(action)) return 'garden'
  if (isCare(action)) return 'needs'
  if (isVisit(action)) return 'harjo'
  return isTrade(action) || (action === 'withdraw' && screen === 'warung') ? 'warung' : 'house'
}
