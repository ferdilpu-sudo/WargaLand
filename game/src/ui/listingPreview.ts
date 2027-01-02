import { now } from '../home/clock.ts'
import { listingSeconds, seconds, shelf } from '../home/kitchen.ts'
import { stall } from '../home/warung.ts'
import { breakEvenUnit, examplePrice, listingEstimate, maxUnit } from '../home/market.ts'
import type { State } from '../home/state.ts'
import { rupiah } from './harvest.ts'

export function priceField(id: string) {
  return `<label for="${id}">Harga per bungkus (Rp)</label>
    <input type="number" id="${id}" min="1" max="${maxUnit}" value="${examplePrice}" required>
    <button type="button" id="use-break-even" class="link" hidden></button>
    <output for="${id}" aria-live="polite"></output>`
}

function priceSummary(estimate: ReturnType<typeof listingEstimate>) {
  if (!estimate) return `Masukkan harga bulat antara Rp1 dan ${rupiah(maxUnit)}.`
  const sales = `Jika keduanya terjual · ${rupiah(estimate.gross)} − biaya maksimal ${rupiah(estimate.fee)} = masuk ${rupiah(estimate.net)}.`
  if (estimate.cassava === undefined) return sales + ' Harga bahan belum tersedia.'
  const { cost, profit, cassava, raw, processed, difference } = estimate
  const result = profit === 0 ? 'Impas' : (profit > 0 ? 'Laba ' : 'Rugi ') + rupiah(Math.abs(profit))
  const comparison = difference === 0 ? 'Hasil sama' :
    (difference > 0 ? 'Olah lebih tinggi ' : 'Jual mentah lebih tinggi ') + rupiah(Math.abs(difference))
  const proceeds = processed < 0 ? '−' + rupiah(-processed) : rupiah(processed)
  return sales + `\nEstimasi bahan ${rupiah(cost)} (singkong ${rupiah(cassava)}/buah dan minyak). ${result} sebelum tenaga.` +
    `\nDari 2 singkong sendiri · jual mentah ${rupiah(raw)} jika kuota Warung cukup. Olah setelah biaya dan minyak ${proceeds}. ${comparison}.`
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
  const reference = stall(time).marketReference
  const stamp = `${reference}-${minutes}-${input.value}`
  if (field.dataset.stamp === stamp) return
  field.dataset.stamp = stamp
  const suggestion = field.querySelector<HTMLButtonElement>('#use-break-even')!
  suggestion.hidden = !reference
  if (reference && suggestion.dataset.reference !== String(reference)) {
    const unit = breakEvenUnit(reference)
    suggestion.dataset.reference = String(reference)
    suggestion.value = String(unit)
    suggestion.textContent = `Isi harga impas · ${rupiah(unit)}/bungkus`
  }
  const estimate = listingEstimate(input.valueAsNumber, reference)
  field.querySelector('[data-duration]')!.textContent = `Total ${minutes} menit nyata dari sekarang.`
  field.querySelector('output')!.textContent = priceSummary(estimate)
  field.querySelector<HTMLButtonElement>('[data-key=makeAndList]')!.disabled = field.dataset.blocked === 'true' || !estimate
}
