import { practice } from './skills.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'

// The payout and quantity match migration 0009. No client-supplied prices.
export const packs = 2
export const payout = 15000
export const deadline = 3600
export const isCatering = (action: string) =>
  ['acceptKitchen', 'deliverKitchen', 'releaseKitchen'].includes(action)

export function catering(s: State, action: string, at: number) {
  check(!s.job, 'Selesaikan tugas bangunanmu dulu.')
  const order = s.kitchenOrder
  if (action === 'acceptKitchen') {
    check(!order || order.due <= at, 'Pesanan dapur masih aktif.')
    s.kitchenOrder = { due: at + deadline }
    return
  }
  check(order && order.due > at, 'Pesanan dapur sudah berakhir.')
  delete s.kitchenOrder
  if (action === 'releaseKitchen') return
  check(action === 'deliverKitchen' && (s.chipBag ?? 0) >= packs, 'Perlu dua bungkus keripik di tas.')
  s.chipBag! -= packs
  s.balance += payout
  s.orders = (s.orders ?? 0) + 1
  practice(s, 'trading', 'active')
  s.kitchenOrders = (s.kitchenOrders ?? 0) + 1
  s.lastKitchen = { at, packs, payout }
}

export const customers = (s: State) => Object.keys(s.chipCustomers ?? {}).length
export const progress = (s: State) => (s.orders ?? 0) + customers(s)
