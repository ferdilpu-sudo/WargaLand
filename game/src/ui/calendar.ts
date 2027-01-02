import { workshop } from './plate.ts'
import { snackNote } from './snack.ts'
import { nextDay, now, realDay } from '../home/clock.ts'
import { bond, friendship, isFriend, places } from '../home/harjo.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

export function friendCard(s: State) {
  const h = bond(s)
  if (!h.topics.length && !h.hosted) return ''
  const hours = Object.entries(places).map(([period, { place, until }]) =>
    `<li>${period} · ${place} hingga ${String(until).padStart(2, '0')}.00</li>`).join('')
  return `<section id="friend-card"><h3>Pak Harjo · ${friendship(h)}</h3>
    <p>Kedekatan ${Math.floor(h.closeness)} · Jamuan ${h.hosted}</p>
    <details><summary>Jadwal waktu desa</summary><ul>${hours}</ul></details>
    ${friendship(h) === 'Sahabat' ? button('inviteGuest', 'Undang Pak Harjo ke rumah') : ''}
    ${workshop(s, true)}${snackNote(h)}${invitation(s, true)}${button('harjo', 'Temui Pak Harjo')}</section>`
}

export function invitation(s: State, agenda: boolean) {
  const h = bond(s)
  if (!isFriend(h)) return ''
  const memory = h.invitedDay === undefined ? '' :
    '<p>Kenangan · Pak Harjo membagi nasi bungkus sambil bercerita tentang warga yang dulu membangun balai bersama.</p>'
  return `<section id="invitation" data-last="${h.invitedDay ?? -1}">
    <h3>Undangan makan harian</h3><p id="invite-time"></p>
    ${agenda ? '' : button('dine', 'Terima nasi bungkus · Gratis')}
    ${memory}</section>`
}

export function tickInvitation() {
  const card = document.getElementById('invitation')
  if (!card) return
  const at = now()
  const available = Number(card.dataset.last) < realDay(at)
  const due = nextDay(at)
  const minutes = Math.ceil((due - at) / 60)
  const label = card.querySelector('#invite-time')!
  const stamp = `${available}-${due}-${minutes}`
  if (label.getAttribute('data-stamp') === stamp) return
  label.setAttribute('data-stamp', stamp)
  const time = new Date(due * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  label.textContent = (available ? 'Nasi bungkus tersedia.' : 'Sudah makan bersama hari ini.') +
    ` Undangan berikutnya ${time} waktu perangkat · ${minutes} menit nyata lagi.`
  const accept = card.querySelector('button')
  if (accept) accept.disabled = !available
}
