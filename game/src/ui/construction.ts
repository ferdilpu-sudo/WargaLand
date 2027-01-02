import { describe, standard } from '../home/decor.ts'
import { now } from '../home/clock.ts'
import { address, stages, type State } from '../home/state.ts'
import { parts, progress, projectAt } from '../home/terrace.ts'
import { button } from './button.ts'

const core = ['Fondasi', 'Struktur', 'Atap', 'Finishing']
const labels = {
  done: 'Selesai',
  ready: 'Siap',
  waiting: 'Menunggu',
  busy: 'Dikerjakan tetangga',
  npc: 'Tukang bekerja',
}

function terraceReport(s: State) {
  if (!s.terrace) return '<p>Teras · Belum dibangun</p>'
  if (s.terrace.done)
    return `<p>Teras · 3/3 · Sudah diresmikan</p><p>Modul · ${describe(s.terrace.style ?? standard)}</p>`
  const project = projectAt(s.plot)
  if (!project) return '<p>Teras · Data proyek belum tersedia</p>'
  const work = progress(project, now())
  const count = work.filter((t) => t.status === 'done').length
  const rows = work.map(({ status }, i) => {
    const task = project.tasks[i]
    const mine = s.job?.plot === project.plot && s.job.task === i && task.mine
    const text =
      status === 'done'
        ? (task.npc ? 'Tukang' : task.mine ? 'Kamu' : 'Tetangga') + ' · selesai'
        : mine
          ? 'Kamu sedang bekerja'
          : labels[status]
    return `<li>${parts[i].name} · ${text}</li>`
  })
  return `<p>Teras · ${count}/3${count === parts.length ? ' · Siap diresmikan' : ''}</p><ol>${rows.join('')}</ol>`
}

export function construction(s: State) {
  const step = stages.indexOf(s.stage) - stages.indexOf('foundation')
  if (step < 0) return ''
  const partial = step < 2 ? ` · ${s.placed ?? 0}/4` : ''
  const phase = step < core.length ? core[step] + partial : 'Selesai'
  const active = s.job ? `<p>Tugasmu · ${parts[s.job.task].name} di ${address(s.job.plot)}</p>` : ''
  const link =
    s.job && s.job.plot !== s.plot
      ? button('help', 'Lanjutkan bantuan')
      : s.terrace || s.goal === 'teras'
        ? button('terrace', 'Lihat proyek teras')
        : ''
  return `<section id="construction"><h3>Pembangunan rumah</h3>
    <p>Rumah inti · ${Math.min(step, core.length)}/4 · ${phase}</p>
    <div id="terrace-progress">${terraceReport(s)}</div>
    <p>Bagian teras yang kamu selesaikan · ${s.built ?? 0} (termasuk bantuan tetangga)</p>
    ${active}${link}</section>`
}

// Leave form values, focus and open details elsewhere in Agenda untouched.
export function refreshConstruction(s: State) {
  const target = document.getElementById('terrace-progress')
  if (target) target.innerHTML = terraceReport(s)
}
