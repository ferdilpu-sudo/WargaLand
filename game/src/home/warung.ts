import { check, integer } from './plan.ts'
import { price, type Shop, type State } from './state.ts'

// Test parameters. The amounts in migrations/0004_warung.sql must match.
export const capacity = 30
export const orderSize = 5
export const orderTime = 3600
const eating = 60

// The stall as last reported by the server, or kept locally in the offline edition.
let shop: Shop = { stock: 12, at: 0, reserved: 0 }
export function setShop(latest?: Shop) {
  if (latest) shop = latest
}
// Villagers eat one cassava a minute.
export function settle({ stock, at, reserved }: Shop, time: number): Shop {
  const eaten = Math.max(0, Math.floor((time - at) / eating))
  return { stock: Math.max(0, stock - eaten), at: at + eaten * eating, reserved }
}
export function stall(time: number) {
  const { stock, reserved } = settle(shop, time)
  return { stock, reserved, room: Math.max(0, capacity - stock - reserved) }
}

export const activeOrder = (s: State, at: number) => (s.order && s.order.due > at ? s.order : undefined)
// Selling the whole first basket earns an order at once. Others earn it with their first sale here.
export const trusted = (s: State) => s.firstHarvest?.sold === 6 || !!s.supplied

const trades = ['supply', 'accept', 'deliver', 'release']
export const isTrade = (action: string) => trades.includes(action)

export function trade(s: State, action: string, value: unknown, at: number) {
  const order = activeOrder(s, at)
  if (action === 'accept') {
    check(!order, 'Selesaikan pesananmu dulu.')
    check(trusted(s), 'Jual singkong ke Bu Sari dulu.')
    s.order = { quantity: orderSize, due: at + orderTime }
    return
  }
  if (action === 'supply') return pay(s, integer(value, s.bag, 1))
  check(order, 'Pesanan sudah berakhir.')
  delete s.order
  if (action === 'release') return
  check(s.bag >= order.quantity, 'Singkong di tas belum cukup.')
  pay(s, order.quantity)
  s.orders = (s.orders ?? 0) + 1
}

function pay(s: State, quantity: number) {
  s.bag -= quantity
  s.balance += quantity * price
  s.supplied = (s.supplied ?? 0) + quantity
}

// The same rule as the database trigger, for the offline edition with one resident.
export function supply(before: Shop, prev: State, next: State, at: number): Shop {
  const added = (next.supplied ?? 0) - (prev.supplied ?? 0)
  const { stock, at: settled } = settle(before, at)
  const reserved = activeOrder(next, at)?.quantity ?? 0
  const after = { stock: stock + added, at: settled, reserved }
  const grew = added > 0 || next.order?.due !== prev.order?.due
  check(!grew || after.stock + reserved <= capacity, full)
  return after
}
export const full = 'Stok warung sudah penuh. Periksa lagi jumlahnya.'
