import { fallback, priceField, priceSummary } from './listingPreview.ts'
import { listingEstimate } from '../home/market.ts'
import { busy, seconds, listingSeconds, unavailable } from '../home/kitchen.ts'
import { limit, nextWater, waterSeconds } from '../home/schedule.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

const resultText = {
  watered: 'Sudah disiram',
  changed: 'Dilewati, tanaman berubah',
  manual: 'Dilewati, sudah ada air',
  cancelled: 'Dibatalkan',
}
function report(s: State) {
  if (!s.watering) return ''
  const items = s.watering.map((task) => {
    const status = task.result
      ? resultText[task.result]
      : `<span data-water-due="${task.due}">Menunggu</span>`
    return `<li>Petak ${task.index + 1} · ${status}</li>`
  })
  return '<ol>' + items.join('') + '</ol><p>Biaya Rp0 · Panen tetap dilakukan sendiri.</p>'
}

export function schedulePanel(s: State, online: boolean) {
  if (!s.garden) return ''
  const title = '<h2 id="water-title" tabindex="-1">Jadwal penyiraman</h2>'
  if (nextWater(s)) return title + report(s) + button('stopWater', 'Batalkan sisa jadwal')
  if (busy(s)) return s.watering ? title + report(s) : ''
  const boxes = s.garden
    .map((bed, i) =>
      bed && !bed.watered ? `<label><input type="checkbox" value="${i}">Petak ${i + 1}</label>` : '',
    )
    .join('')
  if (!boxes) return s.watering ? title + report(s) : ''
  return (
    title +
    report(s) +
    `<fieldset id="watering"><legend>Pilih hingga ${limit} petak kering</legend>
 <p>Mulai saat disimpan, berurutan sesuai nomor petak. Tetap berjalan saat kamu keluar. Penyiraman tidak memerlukan bahan. Biaya awal Rp0.</p>
 <div>${boxes}</div>
 <label for="follow-up">Setelah menyiram</label>
 <select id="follow-up">
   <option value="water">Siram saja</option>
   <option value="cook">Olah keripik</option>
   ${online && s.orders && !s.listing ? '<option value="list">Olah dan titip jual</option>' : ''}
 </select>
 <p id="chain-stock" data-reason="${unavailable(s) ?? ''}" hidden>Disisihkan saat disimpan · 2 singkong dan 1 minyak.
 Hasil 2 bungkus masuk ${fallback(s)} jika tidak dititipkan atau meja penuh.</p>
 <section id="chain-price"></section>
 <output id="chain-summary">Pilih petak untuk melihat durasi.</output>
 ${button('scheduleWater', 'Simpan jadwal', 'primary', true)}
 </fieldset>`
  )
}

const waterSelection = () =>
  Array.from(document.querySelectorAll<HTMLInputElement>('#watering input[type=checkbox]:checked'), el => Number(el.value))

export function scheduleCommand() {
  const beds = waterSelection()
  const mode = document.querySelector('#watering')!.querySelector('select')!.value
  if (mode === 'water') return { action: 'scheduleWater', value: beds }
  const unit = mode === 'list' ? document.querySelector<HTMLInputElement>('#chain-unit')!.valueAsNumber : null
  return { action: 'scheduleChain', value: { beds, unit } }
}

function updatePrice(field: HTMLFieldSetElement, list: boolean) {
  const price = field.querySelector<HTMLElement>('#chain-price')!
  price.hidden = !list
  if (!list) return true
  if (!price.firstChild) price.innerHTML = priceField('chain-unit') +
    '<p>Biaya 5% per bungkus terjual. Pembayaran menunggu pembeli.</p>'
  const estimate = listingEstimate(price.querySelector('input')!.valueAsNumber)
  price.querySelector('output')!.textContent = priceSummary(estimate)
  return !!estimate
}

function updatePlan(field: HTMLFieldSetElement) {
  const mode = field.querySelector('select')!.value
  const cook = mode !== 'water'
  const list = mode === 'list'
  const stock = field.querySelector<HTMLElement>('#chain-stock')!
  stock.hidden = !cook
  const validPrice = updatePrice(field, list)
  const chosen = waterSelection()
  const maxBeds = limit - Number(cook) - Number(list)
  for (const el of field.querySelectorAll<HTMLInputElement>('input[type=checkbox]'))
    el.disabled = !el.checked && chosen.length >= maxBeds
  const duration = chosen.length * waterSeconds + Number(cook) * seconds + Number(list) * listingSeconds
  const steps = ['Petak ' + chosen.map(i => i + 1).join(' → '), cook && 'Olah', list && 'Titip jual']
  const problem = !chosen.length ? 'Pilih petak untuk melihat durasi.' :
    chosen.length > maxBeds ? `Kurangi pilihan menjadi maksimal ${maxBeds} petak.` : cook && stock.dataset.reason
  field.querySelector('#chain-summary')!.textContent = problem ||
    `${steps.filter(Boolean).join(' → ')} · ${duration / 60} menit nyata`
  field.querySelector('button')!.disabled = !!problem || !validPrice
}

export function bindWater(root: HTMLElement) {
  const field = root.querySelector<HTMLFieldSetElement>('#watering')
  if (!field) return
  field.oninput = () => updatePlan(field)
  field.onchange = () => updatePlan(field)
}

export function waterSummary(s: State) {
  if (!s.watering) return ''
  const message = nextWater(s) ? 'Penyiraman terjadwal' : 'Laporan penyiraman'
  const count = s.watering.filter((t) => t.result === 'watered').length
  return button('agenda', message + ' · ' + count + ' dari ' + s.watering.length + ' disiram')
}
