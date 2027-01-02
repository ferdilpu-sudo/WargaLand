import { quote } from './terrace.ts'
import { skillGoal, skillKeys } from './skills.ts'
import { bestFriendThreshold, bond, friendship, friendThreshold, isFriend } from './harjo.ts'
import { collected } from './festival.ts'
import { customers, packs, progress } from './catering.ts'
import { stallOrders } from './table.ts'
import { check } from './plan.ts'
import type { State } from './state.ts'

export const interests = ['stall', 'kitchen', 'customers', 'stories', 'volunteering', 'friend', 'bestFriend', 'savings', ...skillKeys] as const

export function availableInterests(s: State) {
  return interests.filter(key => key !== 'bestFriend' || isFriend(bond(s)))
}

export function chooseInterest(s: State, value: unknown) {
  if (value === null) {
    delete s.interest
    return
  }
  const choice = availableInterests(s).find((key) => key === value)
  check(choice, 'Tujuan tidak tersedia.')
  s.interest = choice
}

// Read existing records, so changing goals never resets or awards progress.
export function milestones(s: State) {
  const stories = collected(s.festival).length
  const visits = s.community?.count ?? 0
  const h = bond(s)
  const materials = s.terrace ? 0 : quote(s, []).materials
  return {
    farming: skillGoal(s, 'farming'), cooking: skillGoal(s, 'cooking'), trading: skillGoal(s, 'trading'),
    carpentry: skillGoal(s, 'carpentry'), exploration: skillGoal(s, 'exploration'),
    savings: { label: 'Tabungan bahan teras', count: s.balance, target: materials, done: s.balance >= materials },
    stories: { label: 'Kumpulkan empat cerita Tejakula', count: stories, target: 4, done: stories === 4 },
    volunteering: { label: 'Ikut kerja bakti tiga kali', count: visits, target: 3, done: visits >= 3 },
    friend: { label: 'Berteman dengan Pak Harjo', count: Number(h.closeness >= friendThreshold) + Number(h.hosted > 0), target: 2, done: isFriend(h) },
    bestFriend: {
      label: 'Menjadi Sahabat Pak Harjo',
      count: Number(h.closeness >= bestFriendThreshold) + Number(h.snack === 'done'),
      target: 2,
      done: friendship(h) === 'Sahabat',
    },
    stall: { label: 'Buka lapak rumah', count: progress(s), target: stallOrders, done: !!s.homeStall },
    kitchen: {
      label: 'Kirim pesanan dapur pertama',
      count: s.kitchenOrders ?? 0,
      target: 1,
      done: !!s.kitchenOrders,
    },
    customers: {
      label: 'Layani tiga pembeli berbeda',
      count: customers(s),
      target: 3,
      done: customers(s) >= 3,
    },
  }
}

export function advice(s: State, at: number) {
  if (s.interest === 'stall' && progress(s) >= stallOrders) return 'Pasang lapak permanen di Warung.'
  if (s.kitchenOrder && s.kitchenOrder.due > at) {
    const missing = packs - (s.chipBag ?? 0)
    return missing <= 0 ? 'Antar dua bungkus ke Bu Sari.' : `Lengkapi tas dengan ${missing} bungkus lagi.`
  }
  if (s.interest === 'customers' && s.orders) {
    if (s.listing) return 'Stok sudah dititipkan. Periksa penjualan di Warung.'
    if (s.chipBag) return 'Titipkan keripik dari tas di Warung.'
    if (s.chips || s.parcel) return 'Ambil keripik ke tas dari persediaan dapur.'
    return 'Siapkan keripik di dapur untuk dititipkan.'
  }
  if (s.interest === 'kitchen') return 'Terima pesanan dapur Bu Sari di Warung.'
  return 'Penuhi pesanan kebun atau dapur di Warung. Pembeli keripik baru juga menambah progres lapak.'
}
