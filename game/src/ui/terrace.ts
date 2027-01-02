import { celebration } from './celebration.ts'
import { workshop } from './decor.ts'
import { now } from '../home/clock.ts'
import { address, type Project, type State } from '../home/state.ts'
import { complete, parts, progress, projectAt, quote, wage, workTime, type Status } from '../home/terrace.ts'
import { duration } from '../home/needs.ts'
import { button, icon } from './button.ts'
import { waiting } from './countdown.ts'
import { rupiah } from './harvest.ts'
import { workWarning } from './needs.ts'
import './terrace.css'

const verbs = ['Memasang lantai', 'Menegakkan tiang', 'Memasang atap']
const chosen = () =>
  parts.map((_, i) => !!document.querySelector<HTMLInputElement>('#hire-' + i)?.checked)
export const buildValue = chosen

function balance(s: State, npc: boolean[]) {
  const { materials, wages, left } = quote(s, npc)
  const sum = `Bahan ${rupiah(materials)} + tukang ${rupiah(wages)}.`
  if (left >= 0) return sum + ` Saldo akhir ${rupiah(left)}.`
  const own = Math.ceil(-left / wage)
  const fix =
    own <= wages / wage
      ? `Kerjakan ${own === 1 ? 'satu' : own} tugas sendiri agar proyek bisa dimulai.`
      : 'Jual hasil kebun atau antar pesanan Bu Sari dulu.'
  return `${sum} Uangmu kurang ${rupiah(-left)}. ${fix}`
}
function plan(s: State) {
  const none = [false, false, false]
  const { rows, materials } = quote(s, none)
  return `<h1>Bangun teras</h1><p>Teras terbuka 2 × 3 m. Rumahmu tetap bisa dipakai selama pembangunan.</p>
    <table><thead><tr><th>Bahan</th><th>Butuh</th><th>Punya</th><th>Biaya</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.material[0].toUpperCase() + r.material.slice(1)}</td><td>${r.need}</td><td>${r.owned}</td><td>${rupiah(r.subtotal)}</td></tr>`).join('')}
    </tbody></table>
    <fieldset><legend>Serahkan ke tukang, ${rupiah(wage)} per tugas</legend>
    ${parts.map((p, i) => `<label><input type="checkbox" id="hire-${i}" /> ${p.name}</label>`).join('')}</fieldset>
    <p role="status" id="quote">${balance(s, none)}</p>
    ${button('build', 'Setujui & mulai', 'primary', materials > s.balance)}
    <p>Tugas yang kamu kerjakan sendiri gratis, ${workTime} detik dan 8 energi per tugas.</p>`
}

const labels: Record<Status, string> = {
  done: 'Selesai',
  npc: 'Dikerjakan tukang',
  busy: 'Dikerjakan warga lain',
  ready: 'Siap dikerjakan',
  waiting: 'Menunggu tahap sebelumnya',
}
export function taskRows(s: State, project: Project, own: boolean) {
  const at = now()
  return progress(project, at)
    .map(({ status, end }, i) => {
      const { npc } = project.tasks[i]
      const left = status === 'npc' && end ? ` · ${Math.ceil((end - at) / 60)} menit` : ''
      const controls = [
        status === 'ready' ? button(`work-${project.plot}-${i}`, `${verbs[i]} · ${duration(s, workTime, at)} detik`, 'primary') : '',
        own && !npc && (status === 'ready' || status === 'waiting')
          ? button('hire-' + i, 'Serahkan ke tukang · ' + rupiah(wage), 'link', s.balance < wage)
          : '',
        own && npc && status === 'waiting' ? button('dismiss-' + i, 'Kerjakan sendiri · +' + rupiah(wage), 'link') : '',
      ]
      const who = status === 'waiting' && npc ? 'Tukang menunggu tahap sebelumnya' : labels[status]
      return `<li data-status="${status}"><b>${parts[i].name}</b><small>${who}${left}</small>${controls.join('')}</li>`
    })
    .join('')
}
export const jobPanel = (s: State) =>
  s.job
    ? waiting('finish', verbs[s.job.task], 'Selesaikan · ' + parts[s.job.task].name, s.job.ready) +
      button('quit', 'Berhenti mengerjakan', 'link')
    : ''

export function terracePanel(s: State, online: boolean) {
  const back = button('house', 'Kembali', 'link')
  if (!s.terrace) return plan(s) + back
  if (s.terrace.done)
    return `<h1>Terasmu sudah jadi</h1><p>Tempat duduk buat tetangga dan Pak Harjo. Sore hari paling ramai.</p>${celebration(s)}${workshop(s)}${button('harjo', 'Temui Pak Harjo', 'primary')}${back}`
  const project = projectAt(s.plot)
  if (s.job && s.job.plot !== s.plot) return `<h1>Bekerja di ${address(s.job.plot)}</h1>${jobPanel(s)}${back}`
  if (!project) return `<h1>Teras</h1><p>Memuat proyek…</p>${button('refresh', 'Periksa lagi')}${back}`
  if (s.job) return `<h1>${verbs[s.job.task]}</h1><p>Tetap di sini sampai selesai. Bahan tidak hilang kalau kamu berhenti.</p>${jobPanel(s)}${back}`
  const ready = complete(project, now())
  const { help } = s.terrace
  const invite = button(help ? 'welcomeOff' : 'welcomeOn', help ? 'Tutup bantuan tetangga' : 'Undang tetangga membantu')
  return `<h1>Membangun teras</h1>${workWarning(s)}
    <ol class="works">${taskRows(s, project, true)}</ol>
    ${ready ? button('open', 'Resmikan teras', 'primary') : online ? invite : ''}
    ${help && !ready ? '<p>Tetangga bisa mengambil tugas yang siap. Mereka tidak bisa mengubah rumahmu.</p>' : ''}${back}`
}
export function bindTerrace(root: HTMLElement, s: State) {
  const fields = root.querySelectorAll<HTMLInputElement>('fieldset input')
  for (const field of fields)
    field.onchange = () => {
      root.querySelector('#quote')!.textContent = balance(s, chosen())
      root.querySelector<HTMLButtonElement>('[data-key=build]')!.disabled = quote(s, chosen()).left < 0
    }
}
export function terraceEntry(s: State) {
  if (!s.terrace) return s.goal === 'teras' ? button('terrace', icon('hammer') + 'Bangun teras') : ''
  const project = projectAt(s.plot)
  const done = project ? progress(project, now()).filter((t) => t.status === 'done').length : 0
  const state = s.terrace.done ? 'sudah jadi' : s.job?.plot === s.plot ? 'sedang dikerjakan' : `${done} dari 3 selesai`
  return button('terrace', icon('hammer') + 'Teras · ' + state)
}
export function terraceMessage(action: string, s: State) {
  const texts: Record<string, string> = {
    decorate: 'Pilihan teras tersimpan',
    build: `Proyek dimulai · Saldo ${rupiah(s.balance)}`,
    work: 'Mulai bekerja',
    finish: 'Pertukangan +10 XP · Energi ' + Math.round(s.needs!.energy),
    quit: 'Kamu berhenti. Tugasnya terbuka lagi',
    assign: 'Pembagian tugas diubah · Saldo ' + rupiah(s.balance),
    open: 'Teras diresmikan',
    welcome: s.terrace?.help ? 'Tetangga sekarang bisa membantu' : 'Bantuan tetangga ditutup',
  }
  return texts[action]
}
