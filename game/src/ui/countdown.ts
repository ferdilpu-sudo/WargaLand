import { tickListing } from './listingPreview.ts'
import { tickResume } from './resume.ts'
import { tickFestival } from './festival.ts'
import { tickCommunity } from './community.ts'
import { tickFair } from './fair.ts'
import { tickInvitation } from './calendar.ts'
import { tickOffer } from './market.ts'
import { now } from '../home/clock.ts'

// A button that waits for a server time, then offers its action.
export function waiting(key: string, label: string, done: string, until: number) {
  return `<button class="primary" data-key="${key}" data-until="${until}" data-label="${label}" data-done="${done}" disabled>${label}</button>`
}
export function kitchenTimer(due: number) {
  return `<p data-kitchen-due="${due}"></p>`
}

function tickKitchen() {
  const el = document.querySelector<HTMLElement>('[data-kitchen-due]')
  if (!el) return
  const left = Math.ceil((Number(el.dataset.kitchenDue) - now()) / 60)
  const text =
    left > 0 ? `Pesanan dapur · sisa ${left} menit nyata` : 'Pesanan dapur berakhir. Perbarui stok di Warung.'
  if (el.textContent === text) return
  el.textContent = text
  if (left <= 0) {
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      '[data-key=deliverKitchen], [data-key=releaseKitchen]',
    ))
      button.disabled = true
  }
}

function tick() {
  tickResume()
  tickFair()
  tickFestival()
  tickCommunity()
  tickInvitation()
  tickKitchen()
  tickListing()
  tickOffer()
  for (const el of document.querySelectorAll<HTMLElement>('[data-water-due]')) {
    const left = Math.ceil((Number(el.dataset.waterDue) - now()) / 60)
    const text = left > 0 ? `Menunggu · ${left} menit` : 'Memeriksa hasil…'
    if (el.textContent !== text) el.textContent = text
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-until]')) {
    const { until, label, done } = button.dataset
    const left = Number(until) - now() + 1
    button.disabled = left > 0
    const text = left > 0 ? `${label} · ${left} detik` : done!
    if (button.textContent !== text) button.textContent = text
  }
}
let timer = 0
export function startCountdown() {
  tick()
  clearInterval(timer)
  if (document.querySelector('button[data-until], #fair, #community, #invitation, #offer-time, [data-water-due], [data-kitchen-due]'))
    timer = window.setInterval(tick, 500)
}
