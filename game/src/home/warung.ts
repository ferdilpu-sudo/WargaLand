import { practice } from './skills.ts'
import { rates } from './market.ts'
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
  const quota = capacity - (shop.quote?.spent ?? 0) - reserved
  return {
    stock,
    reserved,
    quota,
    marketReference: shop.marketReference,
    quote: shop.quote,
    tables: shop.tables,
    kitchenSlots: shop.kitchenSlots,
    room: Math.max(0, Math.min(quota, capacity - stock - reserved)),
  }
}

export const activeOrder = (s: State, at: number) => (s.order && s.order.due > at ? s.order : undefined)
// Selling the whole first basket earns an order at once. Others earn it with their first sale here.
export const trusted = (s: State) => s.firstHarvest?.sold === 6 || !!s.supplied

const trades = ['supply', 'accept', 'deliver', 'release', 'buy', 'backup']
export const isTrade = (action: string) => trades.includes(action)

export function trade(s: State, action: string, value: unknown, at: number, reference?: number) {
  const order = activeOrder(s, at)
  const unit = reference === undefined ? price : rates(reference).sell
  if (action === 'accept') {
    check(!order, 'Selesaikan pesananmu dulu.')
    check(trusted(s), 'Jual singkong ke Bu Sari dulu.')
    s.order = { quantity: orderSize, due: at + orderTime, unit }
    return
  }
  if (action === 'buy' || action === 'backup') {
    check(reference !== undefined)
    const prices = rates(reference)
    return exchange(s, action, 1, prices[action], at)
  }
  if (action === 'supply') return exchange(s, action, integer(value, s.bag, 1), unit, at)
  check(order, 'Pesanan sudah berakhir.')
  delete s.order
  if (action === 'release') return
  exchange(s, action, order.quantity, order.unit ?? price, at)
  s.orders = (s.orders ?? 0) + 1
  practice(s, 'trading', 'active')
}

function exchange(s: State, action: string, quantity: number, unit: number, at: number) {
  const total = quantity * unit
  if (action === 'buy') {
    check(s.balance >= total, 'Saldo belum cukup. Bantuan gratis tersedia di balai.')
    s.balance -= total
    s.bag += quantity
  } else {
    check(s.bag >= quantity, 'Singkong di tas belum cukup.')
    s.bag -= quantity
    s.balance += total
    if (action !== 'backup') s.supplied = (s.supplied ?? 0) + quantity
  }
  s.lastTrade = { action, quantity, unit, at }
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
