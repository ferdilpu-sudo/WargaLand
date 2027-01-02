import { oilPrice } from './market.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'
import { limit, nextWater, settleWater } from './schedule.ts'

export const shelf = 6
export const seconds = 600
export const isKitchen = (key: string) =>
  ['buyOil', 'makeChips', 'stopChips', 'claimChips', 'takeChips'].includes(key)
export const cooking = (s: State) => (s.batch && !s.batch.result ? s.batch : undefined)
export const nextDue = (s: State) => nextWater(s)?.due ?? cooking(s)?.due ?? Infinity

export function unavailable(s: State) {
  if (s.job) return 'Selesaikan tugas bangunanmu dulu.'
  if (cooking(s)) return 'Dapur masih dipakai.'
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
  if (batch && at >= batch.due) batch.result = storeChips(s, 2)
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

export function kitchen(s: State, action: string, at: number) {
  switch (action) {
    case 'buyOil':
      check(!s.job && s.balance >= oilPrice, 'Periksa saldo dan tugas bangunanmu.')
      s.balance -= oilPrice
      s.oil = (s.oil ?? 0) + 1
      break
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
