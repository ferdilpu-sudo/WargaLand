import { storyAlbum, tickStories } from './stories.ts'
import { now } from '../home/clock.ts'
import { harvestWindow } from '../home/festival.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function festivalCard(s: State) {
  const last = s.festival
  const ornament = last?.visible ? button('festival-hide', 'Lepas daun emas') : button('festival-show', 'Pasang daun emas')
  return `<section id="festival" data-last="${last?.start ?? 0}">
    <h3>Festival panen Tejakula</h3><p data-time></p>
    <p>Bagikan singkong sekali per musim untuk menghias papan rumah dengan daun emas.
    Tas · ${s.bag} singkong.${s.job ? ' Selesaikan tugas bangunan dahulu.' : ''}</p>
    ${button('festival-join', 'Bagikan 1 singkong dari tas', '', !s.bag || !!s.job)}
    ${last ? `<p>Ikut ${last.count} musim</p>${ornament}` : ''}
    ${storyAlbum(s)}
  </section>`
}

const date = (at: number) => new Date(at * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export function tickFestival() {
  const el = document.getElementById('festival')
  if (!el) return
  const at = now()
  const { start, end, open, next } = harvestWindow(at)
  const joined = Number(el.dataset.last) >= start
  const left = Math.ceil(((open ? end : next) - at) / 60)
  const stamp = `${start}-${open}-${left}`
  if (el.dataset.stamp === stamp) return
  el.dataset.stamp = stamp
  tickStories(at)
  const join = el.querySelector('button')!
  join.hidden = !open || joined
  join.dataset.key = 'festival-' + start
  const time = `${Math.floor(left / 1440)} hari ${Math.floor(left / 60) % 24} jam ${left % 60} menit`
  const status = open ? `${joined ? 'Sudah ikut.' : 'Buka.'} Tutup dalam ${time} (${date(end)}).` : `Buka dalam ${time}.`
  el.querySelector('[data-time]')!.textContent = `${status} Berikutnya ${date(next)} waktu perangkat.`
}
