import { profitDetails } from './profit.ts'
import { agendaReport } from '../home/agendaReport.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'
import { rupiah } from './harvest.ts'

export function reportCard(s: State) {
  const { water, batch, sales, inventory, listed } = agendaReport(s)
  if (!water && !batch) return ''
  const items = [water, sales ? '' : batch].filter(Boolean).map(text => `<li>${text}</li>`)
  if (sales) {
    const { sold, remaining, returned, net } = sales
    const stock = remaining ? `Sisa ${remaining}` : returned ? `Ditarik ${returned}` : 'Habis'
    items.push(`<li>Terjual ${sold}/2 · ${stock} · Masuk ${rupiah(net)}</li>`)
  }
  const actions = [
    inventory ? button('go-chest', 'Periksa hasil di peti') : '',
    listed ? button('go-warung', 'Periksa titipan di warung') : '',
    water && s.garden ? button('go-garden', 'Periksa petak kebun') : '',
  ]
  return `<section id="agenda-report" aria-label="Hasil tugas terakhir">
    <h2>Hasil terakhir per kegiatan</h2><ul>${items.join('')}</ul>
    ${actions.join('')}</section>${sales ? profitDetails(sales, sales.sold) : ''}`
}
