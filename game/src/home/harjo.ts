import { isMotif } from './plate.ts'
import { serve } from './meals.ts'
import { dayLength, now, realDay, villageTime, type Period } from './clock.ts'
import { check } from './plan.ts'
import { low } from './needs.ts'
import type { Harjo, State } from './state.ts'

// The public schedule. Everyone sees him in the same place, whatever they talk about.
export const places: Record<Period, { site: import('./village.ts').Site; place: string; x: number; until: number }> = {
  pagi: { site: 'bengkel', place: 'bengkel', x: -38, until: 10 },
  siang: { site: 'balai', place: 'proyek balai', x: 4, until: 16 },
  sore: { site: 'home', place: 'teras rumahnya', x: 40, until: 21 },
  malam: { site: 'ronda', place: 'pos ronda', x: 62, until: 5 },
}
export function whereabouts(at = now()) {
  const { period } = villageTime(at)
  const { site, place, x, until } = places[period]
  const end = (until * dayLength) / 24
  const left = (end - (at % dayLength) + dayLength) % dayLength
  return { period, site, place, x, until, minutes: Math.ceil(left / 60) }
}

const blank = (): Harjo => ({ closeness: 0, day: 0, points: 0, topics: [], hosted: 0 })
export const bond = (s: State) => s.harjo ?? blank()

const harvestTopic = ({ firstHarvest: h, harjo }: State) => {
  if (!h || h.feast || harjo?.hosted) return
  return h.sold ? 'panen-jual' : 'panen-simpan'
}
// A promised meal comes first, then news he has not heard, then the day's small talk.
export function topic(s: State, at: number) {
  const { topics, last, hosted } = bond(s)
  const promise = s.firstHarvest?.feast && !hosted ? 'janji' : undefined
  const news = [
    topics.length && s.terrace?.done ? 'teras' : undefined,
    hosted ? 'jamuan' : undefined,
    harvestTopic(s),
    s.orders ? 'pesanan' : undefined,
    s.garden ? 'kebun' : undefined,
  ].filter((id) => id && !topics.includes(id))
  const { period } = villageTime(at)
  const choices = [promise, ...news, `umum-${period}-0`, `umum-${period}-1`]
  return choices.find((id) => id && id !== last)!
}

// Closeness has a daily limit in real days. A dirty guest earns a fifth less.
function befriend(s: State, h: Harjo, amount: number, at: number) {
  const day = realDay(at)
  if (h.day !== day) Object.assign(h, { day, points: 0 })
  const earned = Math.min(10 - h.points, s.needs!.clean < low ? amount * 0.8 : amount)
  h.points = Math.round((h.points + earned) * 100) / 100
  h.closeness = Math.round((h.closeness + earned) * 100) / 100
}
const cheer = (s: State, amount: number) => (s.needs!.mood = Math.min(100, s.needs!.mood + amount))

export const friendThreshold = 20
export const bestFriendThreshold = 50
export const isFriend = (h: Harjo) => h.closeness >= friendThreshold && h.hosted > 0
export const canHost = (s: State, at: number) => villageTime(at).period === 'sore' && s.feast + s.bag >= 2
// His gift answers what happened to the first harvest.
export function offer(s: State) {
  const { topics, gift } = bond(s)
  if (gift) return
  if (topics.includes('panen-jual')) return 'lapak'
  if (topics.includes('panen-simpan')) return 'pot'
}

export const canDine = (h: Harjo, at: number) => isFriend(h) && (h.invitedDay ?? -1) < realDay(at)

export function friendship(h: Harjo) {
  if (!isFriend(h)) return 'Kenalan'
  return h.closeness >= bestFriendThreshold && h.snack === 'done' ? 'Sahabat' : 'Teman'
}

const story = ['acceptSnack', 'shareSnack', 'finishSnack']
function helpAtHall(s: State, h: Harjo, action: string, at: number) {
  check(isFriend(h), 'Jadilah teman Pak Harjo dahulu.')
  if (action === 'acceptSnack') {
    check(!h.snack)
    h.snack = 'accepted'
  } else if (action === 'shareSnack') {
    check(h.snack === 'accepted')
    check(s.chipBag, 'Perlu satu bungkus keripik di tas.')
    s.chipBag--
    h.snack = 'shared'
    befriend(s, h, 5, at)
  } else {
    check(action === 'finishSnack' && h.snack === 'shared')
    h.snack = 'done'
  }
}

const visits = [...story, 'carve', 'dine', 'chat', 'host', 'gift']
export const isVisit = (action: string) => visits.includes(action)

export function visit(s: State, action: string, at: number, value?: unknown) {
  const h = (s.harjo ??= blank())
  if (action === 'carve') {
    check(friendship(h) === 'Sahabat', 'Mengukir bersama perlu status Sahabat.')
    check(isMotif(value), 'Motif tidak tersedia.')
    check((h.motif ?? 'plain') !== value, 'Motif sudah terpasang.')
    h.motif = value
    return
  }
  if (story.includes(action)) return helpAtHall(s, h, action, at)
  if (action === 'dine') {
    check(canDine(h, at), 'Undangan makan belum tersedia.')
    h.invitedDay = realDay(at)
    s.needs!.fed = Math.min(100, s.needs!.fed + 45)
    cheer(s, 25)
    return
  }
  if (action === 'chat') {
    const id = topic(s, at)
    const today = Math.floor(at / dayLength)
    const fresh = !h.topics.includes(id)
    if (fresh) {
      h.topics.push(id)
      befriend(s, h, 2, at)
    }
    // One meaningful talk per village day, so mood cannot be farmed by repeating it.
    if (h.met !== today) cheer(s, 25)
    h.met = today
    h.last = id
    return
  }
  if (action === 'gift') {
    const gift = offer(s)
    check(gift, 'Belum ada yang ditawarkan.')
    h.gift = gift
    return
  }
  check(villageTime(at).period === 'sore', 'Pak Harjo bisa datang pada sore hari.')
  check(s.feast + s.bag >= 2, 'Jamuan perlu dua singkong.')
  serve(s, 'host', value)
  const reserved = Math.min(2, s.feast)
  s.feast -= reserved
  s.bag -= 2 - reserved
  s.needs!.fed = Math.min(100, s.needs!.fed + 45)
  cheer(s, 25)
  h.hosted++
  befriend(s, h, 5, at)
}
