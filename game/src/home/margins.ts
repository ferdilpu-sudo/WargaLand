import type { State } from './state.ts'
import { marketFee, maxUnit, oilPrice, rates } from './market.ts'

export function packMargin(unit: number, fee: number, cassava: number) {
  const cost = cassava + oilPrice / 2
  return { cost, profit: unit - fee - cost }
}

type Sales = { fee: number; net: number }
type Preview = Sales & { margin?: ReturnType<typeof packMargin> }

// Manual sales use the replacement price at settlement. The current price is indicative.
export function manualEstimate(unit: number, count: number, reference?: number): Preview | undefined {
  if (!Number.isSafeInteger(unit) || unit < 1 || unit > maxUnit ||
      !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(unit * count)) return
  const fee = marketFee(unit)
  const sales = { fee: fee * count, net: (unit - fee) * count }
  if (!reference) return sales
  const { cost, profit } = packMargin(unit, fee, rates(reference).buy)
  if (!Number.isSafeInteger(cost * count)) return sales
  return { ...sales, margin: { cost: cost * count, profit: profit * count } }
}

// Only paid packs appear in the seller's receipts. Never reprice them at today's rate.
export function marginReport(history: State['margins']) {
  const rows = (history ?? []).slice(-5).reverse().map(({ unit, fee, cassava, at }) => ({
    unit, fee, at, ...packMargin(unit, fee, cassava),
  }))
  let gross = 0
  let fees = 0
  let cost = 0
  for (const row of rows) {
    gross += row.unit
    fees += row.fee
    cost += row.cost
  }
  const net = gross - fees
  return { rows, gross, fees, net, cost, profit: net - cost }
}
