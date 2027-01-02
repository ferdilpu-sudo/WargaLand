import { marketFee, maxUnit } from './market.ts'
import { check, integer } from './plan.ts'
import type { State, Listing, Offer } from './state.ts'

export const isTable = (key: string) => ['listChips', 'returnChips', 'buyChips'].includes(key)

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
  if (key === 'listChips') return post(s, value)
  if (key === 'returnChips') {
    check(s.listing, 'Tidak ada keripik di meja.')
    s.chipBag = (s.chipBag ?? 0) + s.listing.quantity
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
