import { now } from '../home/clock.ts'
import { listingSeconds, seconds, shelf } from '../home/kitchen.ts'
import { examplePrice, listingEstimate, maxUnit } from '../home/market.ts'
import type { State } from '../home/state.ts'
import { rupiah } from './harvest.ts'

export function priceField(id: string) {
  return `<label for="${id}">Harga per bungkus (Rp)</label>
    <input type="number" id="${id}" min="1" max="${maxUnit}" value="${examplePrice}" required>
    <output for="${id}" aria-live="polite"></output>`
}

export function priceSummary(estimate: ReturnType<typeof listingEstimate>) {
  if (!estimate) return `Masukkan harga bulat antara Rp1 dan ${rupiah(maxUnit)}.`
  return `Jika habis · masuk ${rupiah(estimate.net)} (biaya ${rupiah(estimate.fee)})`
}

export function fallback(s: State) {
  return (s.chips ?? 0) + 2 > shelf ? 'paket klaim tanpa kedaluwarsa' : 'rak peti'
}

export function tickListing() {
  const field = document.querySelector<HTMLFieldSetElement>('#auto-listing')
  if (!field) return
  const input = field.querySelector('input')!
  const time = now()
  const wait = Math.max(0, Number(field.dataset.after) - time)
  const minutes = Math.ceil((wait + seconds + listingSeconds) / 60)
  const stamp = `${minutes}-${input.value}`
  if (field.dataset.stamp === stamp) return
  field.dataset.stamp = stamp
  const estimate = listingEstimate(input.valueAsNumber)
  field.querySelector('[data-duration]')!.textContent = `Total ${minutes} menit nyata dari sekarang.`
  field.querySelector('output')!.textContent = priceSummary(estimate)
  field.querySelector<HTMLButtonElement>('[data-key=makeAndList]')!.disabled = field.dataset.blocked === 'true' || !estimate
}
