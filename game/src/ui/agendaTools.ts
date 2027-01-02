import { bindWater } from './schedule.ts'
import { cooking, holding } from '../home/kitchen.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function pendingTasks(s: State) {
  const water = s.watering?.filter(task => !task.result).length ?? 0
  const batch = cooking(s)
  const posting = batch?.auto && !batch.auto.stopped
  return water + Number(!!batch) + Number(!!posting || holding(s))
}

export function agendaTools(s: State) {
  const count = pendingTasks(s)
  const exit = count ? 'Keluar · Jadwal tetap berjalan' : 'Keluar tanpa jadwal'
  return `<div id="agenda-exit">${button('house', exit)}</div>
    <div id="agenda-tools">
      <p>${count ? `Tugas tersisa · ${count}. Keluar tidak membatalkan tugas tersimpan.` :
        'Belum ada tugas aktif. Pilihan yang belum disimpan akan dilepas saat keluar.'}</p>
      <div class="row"><button type="button" data-jump="kitchen-title">Dapur</button>
      <button type="button" data-jump="water-title">Penyiraman</button></div>
    </div>`
}

export function bindAgendaTools(root: HTMLElement) {
  bindWater(root)
  for (const link of root.querySelectorAll<HTMLButtonElement>('#agenda-tools [data-jump]')) {
    const target = root.querySelector<HTMLElement>('#' + link.dataset.jump)
    if (!target) link.remove()
    else link.onclick = () => {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  }
}
