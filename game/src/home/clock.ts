// One village day lasts 30 real minutes, so one village hour lasts 75 seconds.
export const dayLength = 1800
export type Period = 'pagi' | 'siang' | 'sore' | 'malam'

// The browser clock can be wrong. Keep only its distance from the server, in seconds.
let offset = 0
const local = () => Date.now() / 1000
export function setClock(server?: number) {
  offset = server === undefined ? 0 : server - local()
}
export const now = () => Math.floor(local() + offset)

// Daily limits follow calendar days in Bali.
const baliOffset = 8 * 3600
export const realDay = (at: number) => Math.floor((at + baliOffset) / 86400)
export const nextDay = (at: number) => (realDay(at) + 1) * 86400 - baliOffset

export function villageTime(at: number) {
  const minutes = Math.floor(((at % dayLength) / dayLength) * 1440)
  const hour = Math.floor(minutes / 60)
  const period: Period = hour < 5 || hour >= 21 ? 'malam' : hour < 10 ? 'pagi' : hour < 16 ? 'siang' : 'sore'
  const two = (n: number) => String(n).padStart(2, '0')
  return { hour, period, label: two(hour) + '.' + two(minutes % 60) }
}
