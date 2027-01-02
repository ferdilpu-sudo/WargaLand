import { tickListing } from './listingPreview.ts'
import { reportCard } from './agendaReport.ts'
import { bindWater } from './schedule.ts'
import { pendingTasks } from '../home/agendaReport.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function agendaTools(s: State) {
  const count = pendingTasks(s)
  const exit = count ? 'Keluar · Jadwal tetap berjalan' : 'Keluar tanpa jadwal'
  return `<div id="agenda-exit">${button('house', exit)}</div>
    <div id="agenda-tools">
      <p>${count ? `Tugas tersisa · ${count}. Keluar tidak membatalkan tugas tersimpan.` :
        'Belum ada tugas aktif. Pilihan yang belum disimpan akan dilepas saat keluar.'}</p>
      <div class="row"><button type="button" data-jump="kitchen-title">Dapur</button>
      <button type="button" data-jump="water-title">Penyiraman</button></div>
    </div>${reportCard(s)}`
}

export function bindAgendaTools(root: HTMLElement) {
  bindWater(root)
  const input = root.querySelector<HTMLInputElement>('#auto-unit')
  const suggestion = root.querySelector<HTMLButtonElement>('#use-break-even')
  if (input && suggestion) {
    input.addEventListener('input', tickListing)
    suggestion.onclick = () => {
      input.value = suggestion.value
      tickListing()
      input.focus()
    }
  }
  for (const link of root.querySelectorAll<HTMLButtonElement>('#agenda-tools [data-jump]')) {
    const target = root.querySelector<HTMLElement>('#' + link.dataset.jump)
    if (!target) link.remove()
    else link.onclick = () => {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  }
}
