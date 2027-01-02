import { cooking } from '../home/kitchen.ts'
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

export function schedulePanel(s: State) {
  if (!s.garden) return ''
  const title = '<h2>Jadwal penyiraman</h2>'
  if (nextWater(s)) return title + report(s) + button('stopWater', 'Batalkan sisa jadwal')
  if (cooking(s)) return s.watering ? title + report(s) : ''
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
 <p>Mulai saat disimpan, berurutan sesuai nomor petak. Tetap berjalan saat kamu keluar. Tanpa bahan, biaya maksimal Rp0.</p>
 <div>${boxes}</div><output>Pilih petak untuk melihat durasi.</output>
 ${button('scheduleWater', 'Simpan jadwal', 'primary', true)}
 ${button('house', 'Keluar tanpa jadwal', 'link')}</fieldset>`
  )
}

export const waterSelection = () =>
  Array.from(document.querySelectorAll<HTMLInputElement>('#watering input:checked'), (el) => Number(el.value))
export function bindWater(root: HTMLElement) {
  const field = root.querySelector<HTMLFieldSetElement>('#watering')
  if (!field) return
  field.onchange = () => {
    const chosen = waterSelection()
    field.querySelector('output')!.textContent = chosen.length
      ? `Petak ${chosen.map((i) => i + 1).join(' → ')} · ${(chosen.length * waterSeconds) / 60} menit nyata`
      : 'Pilih petak untuk melihat durasi.'
    field.querySelector<HTMLButtonElement>('[data-key=scheduleWater]')!.disabled = !chosen.length
    for (const el of field.querySelectorAll('input')) el.disabled = !el.checked && chosen.length >= limit
  }
}

export function waterSummary(s: State) {
  if (!s.watering) return ''
  const message = nextWater(s) ? 'Penyiraman terjadwal' : 'Laporan penyiraman'
  const count = s.watering.filter((t) => t.result === 'watered').length
  return button('agenda', message + ' · ' + count + ' dari ' + s.watering.length + ' disiram')
}
