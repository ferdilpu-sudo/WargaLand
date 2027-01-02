import { layoutCommand } from './interior.ts'
import { peerCommand } from './friends.ts'
import { boardCommand } from './board.ts'
import { isTable } from '../home/table.ts'
import type { Screen } from './panel.ts'
import { isKitchen } from '../home/kitchen.ts'
import { waterSelection } from './schedule.ts'
import { splitValue } from './harvest.ts'
import { isGarden } from '../home/garden.ts'
import { buildValue } from './terrace.ts'
import { isBuild } from '../home/terrace.ts'
import { isVisit } from '../home/harjo.ts'
import { isCare } from '../home/needs.ts'
import { isTrade } from '../home/warung.ts'
import { marketCommand } from './market.ts'
import type { State, Command } from '../home/state.ts'
// Keys that carry a bed, a task or an amount.
function numbered(key: string, state: State): Command | undefined {
  if (key.startsWith('decor-')) return { action: 'decorate', value: key.slice(6) }
  if (key.startsWith('focus-')) return { action: 'focus', value: key === 'focus-clear' ? null : key.slice(6) }
  if (key === 'makeAndList') return { action: key, value: document.querySelector<HTMLInputElement>('#auto-unit')!.valueAsNumber }
  if (isKitchen(key)) return { action: key }
  const bed = /^(plant|water|harvest)(\d|All)$/.exec(key)
  if (bed) return { action: bed[1], value: bed[2] === 'All' ? null : Number(bed[2]) }
  if (key === 'build') return { action: key, value: buildValue() }
  if (['welcomeOn', 'welcomeOff'].includes(key)) return { action: 'welcome', value: key === 'welcomeOn' }
  const part = /^(work-(\d+)|hire|dismiss)-(\d)$/.exec(key)
  if (part?.[2]) return { action: 'work', value: { plot: Number(part[2]), task: Number(part[3]) } }
  if (part) return { action: 'assign', value: { task: Number(part[3]), npc: part[1] === 'hire' } }
  if (key.startsWith('aid-')) return { action: 'aid', value: key.slice(4) }
  if (key === 'withdrawAll') return { action: 'withdraw', value: state.chest }
  return variantCommand(key)
}
function variantCommand(key: string): Command | undefined {
  const peer = peerCommand(key) ?? layoutCommand(key)
  if (peer) return peer
  const task = /^volunteer-(sweep|food)-(\d+)$/.exec(key)
  if (task) return { action: 'volunteer', value: { task: task[1], start: Number(task[2]) } }
  const consent = /^memory-(?:(festival|contest|community)-)?(share|hide)-(\d+)$/.exec(key)
  if (consent) return { action: consent[1] ?? 'fair', value: { start: Number(consent[3]), share: consent[2] === 'share' } }
  const event = /^(fair|contest|festival)-([a-z]+|\d+)$/.exec(key)
  if (event) return { action: event[1], value: Number(event[2]) || event[2] }
  const party = /^celebrate-(harjo|sari)-(cassava|chips)$/.exec(key)
  if (party) return { action: 'celebrate', value: { guest: party[1], dish: party[2] } }
  const meal = /^(cook|host|carve)-([a-z]+)$/.exec(key)
  if (meal) return { action: meal[1], value: meal[2] }
}
export function actionFor(key: string, state: State, plot: number): Command | undefined {
  if (key === 'plantPattern') return { action: 'plant', value: 'pattern' }
  if (key === 'scheduleWater') return { action: key, value: waterSelection() }
  if (key === 'split') return { action: 'split', value: splitValue(state.bag) }
  if (key === 'placeOne')
    return { action: state.stage === 'foundation' ? 'mark' : 'panel', value: state.placed ?? 0 }
  const actions: Record<string, unknown> = {
    discardChest: null,
    savePattern: null,
    acceptKitchen: null,
    releaseKitchen: null,
    deliverKitchen: null,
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
    stopWater: null,
    finish: null,
    quit: null,
    open: null,
    acceptSnack: null,
    shareSnack: null,
    finishSnack: null,
    dine: null,
    chat: null,
    host: null,
    gift: null,
    cook: null,
    rest: null,
    wake: null,
    wash: null,
    deliver: null,
    release: null,
  }
  if (Object.hasOwn(actions, key)) return { action: key, value: actions[key] }
  const counted = boardCommand(key) ?? marketCommand(key) ?? numbered(key, state)
  if (counted) return counted
  if (key === 'four') return { action: 'sell', value: 4 }
  if (key === 'teras' || key === 'kebun') return { action: 'goal', value: key }
  if (/^(ridge|paint)\d$/.test(key)) return { action: key.slice(0, -1), value: Number(key.at(-1)) }
}

// Gardening and trading continue on the same screen.
export function screenAfter(action: string, screen: Screen) {
  if (['draftChest', 'moveChest', 'discardChest'].includes(action)) return screen
  if (isTable(action)) return screen === 'stalls' ? 'stalls' : 'warung'
  if (isKitchen(action)) return action === 'buyOil' ? 'warung' : screen
  if (['friend', 'invites', 'scheduleWater', 'stopWater', 'focus', 'fair', 'contest', 'festival', 'community'].includes(action)) return 'agenda'
  if (isGarden(action)) return 'garden'
  if (isCare(action)) return screen === 'balai' ? 'balai' : 'needs'
  if (isBuild(action)) return screen === 'help' ? 'help' : 'terrace'
  if (isVisit(action) || action === 'volunteer') return screen
  return tradeScreen(action, screen)
}

function tradeScreen(action: string, screen: Screen) {
  return isTrade(action) || (action === 'withdraw' && screen === 'warung') ? 'warung' : 'house'
}
