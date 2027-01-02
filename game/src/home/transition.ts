import { check, integer, validate } from './plan.ts'
import { price, type State, type Command } from './state.ts'
function harvest(s: State, action: string, value: unknown) {
  const qty = integer(value, s.bag, 1)
  if (action === 'sell') {
    const revenue = qty * price
    const sales = (s.harvestSales ??= { units: 0, revenue: 0 })
    sales.units += qty
    sales.revenue += revenue
    s.balance += revenue
  } else if (action === 'store') s.chest += qty
  else {
    check(action === 'feast' && qty === 2)
    s.feast += qty
  }
  s.bag -= qty
  if (!s.bag) s.stage = 'goal'
}
function inventory(s: State, action: string, value: unknown) {
  if (action === 'goal') {
    check(value === 'teras' || value === 'kebun')
    s.goal = value
    s.stage = 'home'
  } else if (action === 'deposit') {
    const n = integer(value, s.bag, 1)
    s.bag -= n
    s.chest += n
  } else {
    check(action === 'withdraw')
    const n = integer(value, s.chest, 1)
    s.bag += n
    s.chest -= n
  }
}
function build(s: State, action: string, value: unknown) {
  if (action === 'assist') {
    s.stage = 'bed'
    return
  }
  switch (s.stage) {
    case 'foundation':
      check(action === 'mark')
      s.stage = 'structure'
      break
    case 'structure':
      check(action === 'panel')
      s.stage = 'roof'
      break
    case 'roof':
      check(action === 'ridge')
      s.ridge = integer(value, 1)
      s.stage = 'finish'
      break
    case 'finish':
      check(action === 'paint')
      s.paint = integer(value, 2)
      s.stage = 'bed'
      break
  }
}
export function apply(prev: State, { action, value }: Command): State {
  const s = structuredClone(prev)
  if (action === 'avatar') {
    check(value === 'female' || value === 'male')
    s.avatar = value
  } else
    switch (s.stage) {
      case 'land':
        check(action === 'claim')
        s.plot = integer(value, 30, 1)
        s.stage = 'draft'
        break
      case 'draft':
        if (action === 'edit') s.plan = validate(value)
        else {
          check(action === 'confirm' || action === 'skip')
          s.plan = validate(s.plan)
          s.stage = action === 'skip' ? 'bed' : 'foundation'
        }
        break
      case 'bed':
        check(action === 'spawn')
        s.spawn = true
        s.stage = 'basket'
        break
      case 'basket':
        check(action === 'take')
        s.bag = 6
        s.harvestSales = { units: 0, revenue: 0 }
        s.stage = 'choice'
        break
      case 'choice':
        harvest(s, action, value)
        break
      case 'goal':
        check(action === 'goal')
        inventory(s, action, value)
        break
      case 'home':
        inventory(s, action, value)
        break
      default:
        build(s, action, value)
    }
  s.version++
  return s
}
