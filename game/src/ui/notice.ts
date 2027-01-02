import type { State } from '../home/state.ts'
import { rupiah } from './harvest.ts'
let timer = 0
export function notify(text: string) {
  const el = document.querySelector<HTMLElement>('#notice')!
  el.hidden = false
  el.textContent = text
  clearTimeout(timer)
  timer = window.setTimeout(() => (el.hidden = true), 3600)
}

export function savedMessage(action: string, state: State) {
  if (['split', 'sell', 'store', 'feast'].includes(action) && state.firstHarvest)
    return `Total panen +${rupiah(state.firstHarvest.income)} · Sisa tas ${state.bag}`
  if (action === 'goal') return `Tersimpan · Tempat ${state.goal} ditandai di halaman`
  return 'Tersimpan · ' + (state.stage === 'home' ? 'Rumahmu siap' : 'Progres diperbarui')
}
