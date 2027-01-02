import { integer } from './plan.ts'
import { price } from './state.ts'

// One 30-minute period. Demand and available supply must already exclude reservations.
export function referencePrice(base: number, previous: number, demand: number, supply: number) {
  integer(base, Number.MAX_SAFE_INTEGER / 4, 1)
  integer(previous, Number.MAX_SAFE_INTEGER / 4, 1)
  integer(demand, Number.MAX_SAFE_INTEGER / 2)
  integer(supply, Number.MAX_SAFE_INTEGER / 2)
  if (!demand && !supply) return previous
  const target = base * (1 + (0.4 * (demand - supply)) / (demand + supply))
  const bounded = Math.max(0.7 * base, Math.min(1.4 * base, target))
  return Math.round(Math.max(previous * 0.9, Math.min(previous * 1.1, bounded)))
}

export const marketFee = (amount: number) => Math.round(amount / 20)
export const oilPrice = 2000
export const examplePrice = 7500
export const maxUnit = Math.floor(Number.MAX_SAFE_INTEGER / 100)
export function chips(unit: number, cassava = price) {
  integer(unit, maxUnit, 1)
  integer(cassava, maxUnit, 1)
  const cost = 2 * cassava + oilPrice
  const gross = 2 * unit
  const fee = 2 * marketFee(unit)
  const net = gross - fee
  return { cost, gross, fee, net, profit: net - cost }
}

// The cooperative and the buyer round each unit before quoting a total.
export function rates(reference: number) {
  const sell = Math.round((reference * 90) / 100)
  return {
    sell,
    buy: Math.round((reference * 110) / 100),
    backup: Math.min(sell, Math.round((price * 70) / 100)),
  }
}

type Batch = ReturnType<typeof chips>
type Comparison = { cassava: number; raw: number; processed: number; difference: number }
type Estimate = (Batch & Comparison) | (Pick<Batch, 'gross' | 'fee' | 'net'> & { cassava?: never; profit?: never })

// Two individual purchases must cost the same as selling the whole batch.
export function listingEstimate(unit: number, reference?: number): Estimate | undefined {
  if (!Number.isSafeInteger(unit) || unit < 1 || unit > maxUnit) return
  if (reference) {
    const { buy: cassava, sell } = rates(reference)
    const batch = chips(unit, cassava)
    // Both paths use the same harvest. Only processing consumes oil.
    const raw = 2 * sell
    const processed = batch.net - oilPrice
    return { ...batch, cassava, raw, processed, difference: processed - raw }
  }
  const { gross, fee, net } = chips(unit)
  return { gross, fee, net }
}

// Rounded fees can leave two consecutive prices with the same net proceeds.
// Find the first one that covers replacement costs for a full batch.
export function breakEvenUnit(reference: number) {
  const { buy } = rates(reference)
  let low = 1
  let high = maxUnit
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (chips(mid, buy).profit < 0) low = mid + 1
    else high = mid
  }
  return low
}
