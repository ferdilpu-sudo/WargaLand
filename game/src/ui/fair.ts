import { festivalCard } from './festival.ts'
import { communityCard } from './community.ts'
import { contestCard } from './contest.ts'
import { now } from '../home/clock.ts'
import { fairWindow } from '../home/fair.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'
import './fair.css'

const styles = { sunset: 'Senja', sea: 'Laut', off: 'Lepas' }

export function fairCard(s: State, online = false) {
  if (s.stage !== 'home') return ''
  const last = s.fair
  const controls = last ? Object.entries(styles).map(([key, label]) =>
    button('fair-' + key, label, '', last.lantern === key)).join('') : ''
  return `<section id="fair" data-last="${last?.start ?? 0}">
    <h3>Pasar malam Tejakula</h3><p id="fair-clock"></p>
    <p>Bagikan sampel tanpa bayaran sekali per pekan. Buka lampion rumah pada kunjungan pertama.</p>
    <p>Tas · ${s.chipBag ?? 0} bungkus keripik${s.job ? ' · Selesaikan tugas dahulu' : ''}</p>
    ${button('fair-join', 'Bagikan 1 bungkus dari tas', 'primary', !s.chipBag || !!s.job)}
    ${last ? `<p>Ikut ${last.count} kali · Lampion ${last.lantern === 'off' ? 'dilepas' : styles[last.lantern]}</p>
      <div class="row">${controls}</div>` : ''}
    ${contestCard(s)}${communityCard(s, online)}
  </section>${festivalCard(s)}`
}

const date = (at: number) => new Date(at * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export function tickFair() {
  const card = document.getElementById('fair')
  if (!card) return
  const at = now()
  const { start, end, open, next } = fairWindow(at)
  const joined = Number(card.dataset.last) >= start
  const left = Math.ceil(((open ? end : next) - at) / 60)
  const stamp = `${start}-${open}-${left}`
  if (card.dataset.stamp === stamp) return
  card.dataset.stamp = stamp
  const join = card.querySelector<HTMLButtonElement>('.primary')!
  join.hidden = !open || joined
  join.dataset.key = 'fair-' + start
  const contest = card.querySelector<HTMLElement>('#contest')!
  const entered = Number(contest.dataset.last) >= start
  const submit = contest.querySelector('button')!
  submit.hidden = !open || entered
  submit.dataset.key = 'contest-' + start
  contest.querySelector('#contest-status')!.textContent = !open ? 'Ikut saat pasar buka.' : entered ? 'Sudah dinilai pekan ini.' : ''
  const time = `${Math.floor(left / 60)} jam ${left % 60} menit nyata`
  const status = open ? `${joined ? 'Sudah ikut.' : 'Buka.'} Tutup dalam ${time} (${date(end)}).` : `Buka dalam ${time}.`
  card.querySelector('#fair-clock')!.textContent = `${status} Berikutnya ${date(next)} waktu perangkat.`
}
