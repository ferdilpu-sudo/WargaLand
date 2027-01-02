import { bestFriendThreshold, isFriend } from '../home/harjo.ts'
import type { Harjo, State } from '../home/state.ts'
import { button } from './button.ts'

const steps = {
  accepted: 'Bawa satu bungkus keripik dari tas ke balai. Ambil dari rak peti atau olah di Agenda.',
  shared: 'Keripik sudah dibagikan. Temui Pak Harjo untuk bercerita.',
  done: 'Saat keripik dibagikan, warga sepakat bergiliran memperbaiki atap balai.',
}

export function snackNote(h: Harjo) {
  if (!isFriend(h)) return ''
  const note = h.snack ? steps[h.snack] : 'Pak Harjo ingin meminta bantuanmu.'
  const goal = h.snack === 'done' && h.closeness >= bestFriendThreshold ? '' : '<small>Sahabat · ' + bestFriendThreshold + ' kedekatan dan satu cerita selesai.</small>'
  return `<h3>Kudapan kerja bakti${h.snack === 'done' ? ' · Selesai' : ''}</h3><p>${note}</p>${goal}`
}

export function snackStory(h: Harjo) {
  if (!isFriend(h)) return ''
  const note = snackNote(h)
  switch (h.snack) {
    case 'accepted': return note + button('balai', 'Ke balai warga')
    case 'shared': return note + button('finishSnack', 'Ceritakan pertemuan di balai')
    case 'done': return note + '<blockquote>“Dulu aku naik sendiri setiap genteng bocor. Sekarang sudah ada yang pegang tangganya.”</blockquote>'
    default: return note + '<blockquote>“Bisa bawa satu bungkus keripik untuk rapat di balai? Kapan saja kamu sempat.”</blockquote>' +
      button('acceptSnack', 'Bersedia membantu · Tanpa tenggat')
  }
}

export function snackAtHall(s: State) {
  if (s.harjo?.snack === 'accepted')
    return `<h3>Kudapan kerja bakti</h3><p>Keripik di tas · ${s.chipBag ?? 0} bungkus. Sumbangan ini tanpa bayaran.</p>` +
      button('shareSnack', 'Bagikan 1 bungkus dari tas', '', !s.chipBag)
  if (s.harjo?.snack === 'shared')
    return '<p>“Aku bisa bantu hari Minggu,” kata seorang warga. Dua orang lagi ikut mengangkat tangan.</p>' +
      button('harjo', 'Kembali ke Pak Harjo')
  return ''
}
