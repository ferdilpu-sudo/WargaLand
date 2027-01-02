import { gardenSize } from './garden.ts'
import { rates } from './market.ts'
import { price, type State } from './state.ts'

// One harvested bed yields one saleable cassava. Only loose stock is counted.
export function harvestPlan(s: State, target: number, online: boolean, reference?: number) {
  if (online && !reference) return
  const unit = online ? rates(reference!).sell : price
  const sell = Math.ceil(Math.max(0, target - s.balance) / unit)
  const stock = Math.min(sell, s.bag + s.chest)
  const grow = sell - stock
  const beds = s.garden?.length || gardenSize
  return { unit, sell, stock, grow, beds, rounds: Math.ceil(grow / beds) }
}
