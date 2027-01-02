import { landTask } from './invite.ts'
import { stages, type Entry, type Stage, type State } from '../home/state.ts'
import './agenda.css'

const milestones = [
  ['land', 'Klaim kavling'],
  ['draft', 'Atur rumah'],
  ['foundation', 'Bangun rumah'],
  ['bed', 'Tetapkan titik pulang'],
  ['basket', 'Kelola panen'],
  ['goal', 'Pilih rencana'],
] as const

export function agenda(s: State, full: boolean, entry: Entry) {
  const tasks: Record<Stage, string> = {
    land: landTask(s, entry, full) ?? 'Pilih alamat kosong dan klaim kavlingmu.',
    draft: 'Bandingkan halaman, atur pintu dan kusen, lalu periksa biaya paket awal Rp0.',
    foundation: 'Tandai sudut fondasi dengan patok atau minta bantuan gratis.',
    structure: 'Pasang panel dinding pada garis kuning atau minta bantuan gratis.',
    roof: 'Pilih arah bubungan atap atau minta bantuan gratis.',
    finish: 'Pilih warna cat dinding atau minta bantuan gratis.',
    bed: 'Pilih kasur untuk menetapkan titik pulang.',
    basket: 'Ambil enam singkong dari keranjang di depan peti.',
    choice: `Masih ada ${s.bag} singkong di tas. Jual, simpan di peti atau sisihkan dua untuk jamuan.`,
    goal: 'Pilih teras untuk menyambut tamu atau kebun untuk menanam pangan.',
    home: 'Pengenalan selesai. Kamu bisa mengubah rencana kapan saja.',
  }
  const stage = stages.indexOf(s.stage)
  const current = milestones.filter(([first]) => stages.indexOf(first) <= stage).length - 1
  const done = s.stage === 'home' ? milestones.length : current
  const items = milestones.map(([, name], i) => {
    const status = i < done ? 'Selesai' : i === done ? 'Sekarang' : 'Berikutnya'
    return `<li ${i === done ? 'aria-current="step"' : ''}><span>${name}</span><small>${status}</small></li>`
  })
  return `<p>${tasks[s.stage]}</p>
    <progress aria-label="Tahap Pulang selesai" max="${milestones.length}" value="${done}"></progress>
    <ol class="milestones" aria-label="Tahap Pulang">${items.join('')}</ol>`
}
