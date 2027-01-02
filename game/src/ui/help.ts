import { now } from '../home/clock.ts'
import { address, type State } from '../home/state.ts'
import { complete, helpLimit, openSites } from '../home/terrace.ts'
import { button, icon } from './button.ts'
import { workWarning } from './needs.ts'
import { jobPanel, taskRows } from './terrace.ts'

export function helpPanel(s: State, online: boolean) {
  const back = button('house', 'Kembali', 'link')
  if (!online) return `<h1>Papan kerja bakti</h1><p>Di versi offline belum ada tetangga yang bisa dibantu.</p>${back}`
  const stats = `<div class="stats"><span>Kerukunan</span><span id="harmony">${s.harmony ?? 0}</span></div>`
  if (s.job) return `<h1>Bekerja di ${address(s.job.plot)}</h1>${stats}${jobPanel(s)}${back}`
  const sites = openSites(s.plot).filter((p) => !complete(p, now()))
  const list = sites.map(
    (p) => `<section aria-label="Teras ${address(p.plot)}"><h2>Teras ${address(p.plot)}</h2>
      <ol class="works">${taskRows(s, p, false)}</ol></section>`,
  )
  return `<h1>Bantu tetangga</h1>${stats}${workWarning(s)}
    ${list.join('') || '<p>Belum ada tetangga yang meminta bantuan.</p>'}
    <p>Tugas pertama di tiap proyek memberi 10 kerukunan, untuk ${helpLimit} proyek per hari nyata. Setelah itu kamu tetap bisa membantu.</p>
    ${button('refresh', 'Periksa lagi')}${back}`
}
export function helpEntry(s: State) {
  const count = openSites(s.plot).filter((p) => !complete(p, now())).length
  return button('help', icon('users') + 'Bantu tetangga' + (count ? ` · ${count} proyek` : ''))
}
