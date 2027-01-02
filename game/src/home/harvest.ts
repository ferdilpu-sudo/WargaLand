import { check, integer } from './plan.ts'
import { price, type State } from './state.ts'

export type Split = { sold: number; stored: number; feast: number }
// What each part of the basket leads to. The preview and the saved receipt share these rules.
export function outcomes({ sold, stored, feast }: Split) {
  return {
    order: sold === 6,
    feasts: Math.floor(feast / 2),
    meals: Math.floor(stored / 2),
  }
}

export function harvest(s: State, action: string, value: unknown) {
  let sell = 0,
    store = 0,
    feast = 0
  if (action === 'split') {
    check(value && typeof value === 'object')
    const parts = value as Record<string, unknown>
    sell = integer(parts.sell, s.bag)
    feast = integer(parts.feast, s.bag)
    store = integer(parts.store, s.bag)
    check(feast % 2 === 0 && sell + store + feast === s.bag, 'Periksa jumlah pembagian singkong.')
  } else {
    const qty = integer(value, s.bag, 1)
    if (action === 'sell') sell = qty
    else if (action === 'store') store = qty
    else {
      check(action === 'feast' && qty === 2)
      feast = qty
    }
  }

  s.balance += sell * price
  s.chest += store
  s.feast += feast
  s.bag -= sell + store + feast
  // During the introduction only the first basket can supply inventory.
  // Freeze the totals before later transfers between the chest and bag.
  const sold = 6 - s.bag - s.chest - s.feast
  s.firstHarvest = { sold, stored: s.chest, feast: s.feast, income: sold * price }
  if (!s.bag) s.stage = 'goal'
}
