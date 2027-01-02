import { practice } from './skills.ts'
import { maxUnit, oilPrice, rates } from './market.ts'
import { check, integer } from './plan.ts'
import type { State } from './state.ts'
import { limit, nextWater, scheduleWater, settleWater } from './schedule.ts'

export const shelf = 6
export const seconds = 600
export const isKitchen = (key: string) =>
  ['scheduleChain', 'buyOil', 'makeChips', 'makeAndList', 'stopListing', 'stopChips', 'claimChips', 'takeChips'].includes(key)
export const cooking = (s: State) => (s.batch && !s.batch.result ? s.batch : undefined)
export const listingSeconds = 300
export const holding = (s: State) => s.batch?.result === 'held'
export const busy = (s: State) => cooking(s) || holding(s)
export const nextDue = (s: State) =>
  nextWater(s)?.due ?? cooking(s)?.due ?? (holding(s) ? s.batch!.auto!.due : Infinity)

export function unavailable(s: State) {
  if (s.job) return 'Selesaikan tugas bangunanmu dulu.'
  if (busy(s)) return 'Dapur masih dipakai.'
  if (nextWater(s) && s.watering!.length >= limit) return 'Tunggu jadwal penyiraman selesai.'
  if (!s.oil) return 'Beli minyak di Warung Bu Sari.'
  if (s.chest + s.bag < 2) return 'Perlu dua singkong dari peti atau tas.'
}

export function storeChips(s: State, amount: number) {
  if ((s.chips ?? 0) + amount > shelf) {
    s.parcel = (s.parcel ?? 0) + amount
    return 'parcel'
  }
  s.chips = (s.chips ?? 0) + amount
  return 'chest'
}

export function settleAgenda(s: State, at: number) {
  settleWater(s, at)
  const batch = cooking(s)
  if (batch && at >= batch.due) {
    batch.result = batch.auto && !batch.auto.stopped ? 'held' : storeChips(s, 2)
    practice(s, 'cooking', 'scheduled')
  }
  // Only the output of this batch can be transferred. Never draw from free stock.
  const order = s.batch?.auto
  if (order && holding(s) && at >= order.due) {
    if (s.listing || !s.orders) s.batch!.result = storeChips(s, 2)
    else {
      s.listing = { quantity: 2, unit: order.unit, ticket: s.version + 1 }
      if (order.cassava) {
        s.lastConsignment = { ticket: s.listing.ticket, unit: order.unit, cassava: order.cassava }
      }
      s.batch!.result = 'listed'
    }
  }
  return s
}

function reserve(s: State, at: number) {
  const reason = unavailable(s)
  check(!reason, reason)
  const fromChest = Math.min(2, s.chest)
  s.chest -= fromChest
  s.bag -= 2 - fromChest
  s.oil = s.oil! - 1
  const after = nextWater(s) ? s.watering!.at(-1)!.due : at
  s.batch = { fromChest, due: after + seconds }
}

export function kitchen(s: State, action: string, at: number, value?: unknown, reference?: number) {
  switch (action) {
    case 'buyOil':
      check(!s.job && s.balance >= oilPrice, 'Periksa saldo dan tugas bangunanmu.')
      s.balance -= oilPrice
      s.oil = (s.oil ?? 0) + 1
      break
    case 'scheduleChain':
      return scheduleChain(s, at, value, reference)
    case 'makeAndList':
      return scheduleListing(s, at, value, reference)
    case 'stopListing':
      return cancelListing(s)
    case 'makeChips':
      return reserve(s, at)
    case 'stopChips': {
      const batch = cooking(s)
      check(batch, 'Tidak ada produksi aktif.')
      s.chest += batch.fromChest
      s.bag += 2 - batch.fromChest
      s.oil = (s.oil ?? 0) + 1
      batch.result = 'cancelled'
      break
    }
    case 'takeChips':
      check(s.chips)
      s.chipBag = (s.chipBag ?? 0) + s.chips
      s.chips = 0
      break
    case 'claimChips': {
      const amount = Math.min(s.parcel ?? 0, shelf - (s.chips ?? 0))
      check(amount > 0, 'Periksa paket dan ruang peti.')
      s.parcel! -= amount
      storeChips(s, amount)
      break
    }
  }
}

function scheduleListing(s: State, at: number, value: unknown, reference?: number) {
  check(s.orders && !s.listing, 'Selesaikan pesanan pertama dan kosongkan meja dulu.')
  check(!nextWater(s) || s.watering!.length + 2 <= limit, 'Maksimal tiga tugas.')
  const unit = integer(value, maxUnit, 1)
  reserve(s, at)
  s.batch!.auto = { cassava: reference ? rates(reference).buy : undefined, unit, due: s.batch!.due + listingSeconds }
}

function cancelListing(s: State) {
  const order = s.batch?.auto
  check(order && !order.stopped && busy(s))
  order.stopped = true
  if (holding(s)) s.batch!.result = storeChips(s, 2)
}

// apply() works on a clone. A failed reservation discards the entire plan.
function scheduleChain(s: State, at: number, value: unknown, reference?: number) {
  check(!busy(s), 'Dapur masih dipakai.')
  const plan = value as { beds?: unknown; unit?: unknown } | null
  check(plan && Array.isArray(plan.beds), 'Pilih petak penyiraman.')
  scheduleWater(s, plan.beds, at)
  if (plan.unit === null) return reserve(s, at)
  check(reference, 'Titip jual memerlukan harga pasar online.')
  scheduleListing(s, at, plan.unit, reference)
}
