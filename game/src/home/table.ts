import { catering, isCatering, progress } from './catering.ts'
import { marketFee, maxUnit, oilPrice } from './market.ts'
import { check, integer } from './plan.ts'
import type { State, Listing, Offer } from './state.ts'

export const stallOrders = 5
export const stallUnlocked = (s: State) => s.stage === 'home' && progress(s) >= stallOrders

export const isTable = (key: string) =>
  isCatering(key) || ['installStall', 'listChips', 'returnChips', 'buyChips'].includes(key)

function post(s: State, value: unknown) {
  check(s.orders && !s.listing, 'Selesaikan pesanan pertama dan kosongkan meja dulu.')
  const input = value as Listing
  const unit = integer(input?.unit, maxUnit, 1)
  const quantity = integer(input?.quantity, s.chipBag ?? 0, 1)
  check(Number.isSafeInteger(unit * quantity), 'Nilai titipan terlalu besar.')
  s.chipBag! -= quantity
  s.listing = { unit, quantity, ticket: s.version + 1 }
}

// The database matches this receipt against the listing in the same write.
export function tradeChips(s: State, key: string, value: unknown, at: number) {
  if (isCatering(key)) return catering(s, key, at)
  if (key === 'installStall') {
    check(
      stallUnlocked(s) && !s.homeStall,
      'Lapak memerlukan lima pesanan selesai dan hanya dipasang sekali.',
    )
    s.homeStall = true
    return
  }
  if (key === 'listChips') return post(s, value)
  if (key === 'returnChips') {
    check(s.listing, 'Tidak ada keripik di meja.')
    s.chipBag = (s.chipBag ?? 0) + s.listing.quantity
    if (s.lastConsignment?.ticket === s.listing.ticket) s.lastConsignment.returned = s.listing.quantity
    delete s.listing
    return
  }
  check(key === 'buyChips')
  const input = value as Offer
  const plot = integer(input?.plot, 30, 1)
  const unit = integer(input?.unit, maxUnit, 1)
  const ticket = integer(input?.ticket, Number.MAX_SAFE_INTEGER, 1)
  check(plot !== s.plot && s.balance >= unit, 'Periksa saldo dan pilih meja warga lain.')
  s.balance -= unit
  s.chipBag = (s.chipBag ?? 0) + 1
  s.purchase = { plot, unit, ticket, fee: marketFee(unit), at }
}

// Only purchases and withdrawals reduce a listing. Match its ticket so a later
// manual offer never changes the totals of the last automatic consignment.
export function consignmentReport(s: State) {
  const order = s.lastConsignment
  if (!order) return
  const remaining = s.listing?.ticket === order.ticket ? s.listing.quantity : 0
  const returned = order.returned ?? 0
  const sold = 2 - remaining - returned
  const gross = sold * order.unit
  const fee = sold * marketFee(order.unit)
  const net = gross - fee
  const cost = sold * (order.cassava + oilPrice / 2)
  return { sold, remaining, returned, gross, fee, net, cost, profit: net - cost }
}
