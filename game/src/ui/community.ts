import { now } from '../home/clock.ts'
import { participants } from '../home/community.ts'
import { fairWindow } from '../home/fair.ts'
import { helpLimit } from '../home/harmony.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function communityCard(s: State, online: boolean, hall = false) {
  const last = s.community
  const task = last?.task === 'sweep' ? 'Menyapu' : 'Berbagi keripik'
  const memory = last ? `<p>Terakhir · ${task} · +${last.points} kerukunan. Total ikut ${last.count} kali.</p>` : ''
  const actions = hall ? `
    <p>Pilih satu tugas. Hingga 10 kerukunan, berbagi batas ${helpLimit} proyek per hari dengan bantuan teras.</p>
    ${s.job ? '<p>Selesaikan tugas bangunan dahulu.</p>' : ''}
    ${button('volunteer-sweep', 'Sapu balai · Kebersihan −5', '', !!s.job)}
    ${button('volunteer-food', 'Sumbang 1 bungkus keripik dari tas', '', !!s.job || !s.chipBag)}`
    : button('balai', 'Ikut di balai')
  return `<section id="community" data-last="${last?.start ?? 0}" data-online="${online}">
    <h3>Kerja bakti balai</h3><p data-tally></p><div data-tasks>${actions}</div>
    ${memory}${online && hall ? button('refresh', 'Perbarui jumlah peserta') : ''}</section>`
}

export function tickCommunity() {
  const card = document.getElementById('community')
  if (!card) return
  const { start, open, next } = fairWindow(now())
  const joined = Number(card.dataset.last) === start
  const count = participants(start, joined)
  const stamp = `${start}-${open}-${count}`
  if (stamp === card.dataset.stamp) return
  card.dataset.stamp = stamp
  const tasks = card.querySelector<HTMLElement>('[data-tasks]')!
  tasks.hidden = !open || joined
  for (const b of tasks.querySelectorAll<HTMLButtonElement>('[data-key^="volunteer-"]')) {
    const task = b.dataset.key!.split('-')[1]
    b.dataset.key = `volunteer-${task}-${start}`
  }
  const time = new Date(next * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  const status = open ? (joined ? 'Kamu sudah membantu.' : 'Berlangsung selama pasar malam.') : `Berikutnya ${time} waktu perangkat.`
  const total = card.dataset.online === 'true' ? ` Peserta ${open ? 'saat ini' : 'terakhir'} · ${count} warga.` : ''
  card.querySelector('[data-tally]')!.textContent = status + total
}
