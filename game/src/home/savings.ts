import { parts, quote } from './terrace.ts'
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

// Every task has the same wage. Compare counts without changing the actual work assignments.
export function terraceBudgets(s: State, online: boolean, reference?: number) {
  if (s.terrace) return []
  return Array.from({ length: parts.length + 1 }, (_, hired) => {
    const { total, wages, left } = quote(s, parts.map((_, i) => i < hired))
    const plan = left < 0 ? harvestPlan(s, total, online, reference) : undefined
    return { hired, total, wages, left, plan }
  })
}
