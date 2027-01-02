import { neighbours } from '../home/friends.ts'
import { address, type State, type Peer } from '../home/state.ts'
import { button } from './button.ts'

const labels = { incoming: 'Ajakan masuk', outgoing: 'Menunggu', friend: 'Teman', free: 'Warga', blocked: 'Diblokir' }
function controls({ plot, status, ticket }: Peer) {
  const act = (op: string, text: string) => button(`peer-${op}-${plot}-${ticket}`, text)
  if (status === 'blocked') return act('unblock', 'Buka blokir')
  const choices = {
    incoming: act('accept', 'Terima') + act('remove', 'Tolak secara privat'),
    outgoing: act('remove', 'Batalkan ajakan'),
    friend: act('remove', 'Akhiri pertemanan'),
    free: act('ask', 'Ajak berteman'),
  }
  return choices[status] + '<details><summary>Keamanan</summary>' +
    act('block', 'Blokir pertemanan') + act('report', 'Laporkan dan blokir') + '</details>'
}

export function friendList(s: State) {
  const rows = neighbours()
  const count = rows.filter(p => p.status === 'incoming').length
  const list = rows.map(p => `<details><summary>${address(p.plot)} · ${labels[p.status]}</summary>
    ${controls(p)}</details>`)
  return `<section id="neighbours"><details><summary>Teman kampung · ${count} ajakan</summary>
    <p>Ajakan berlaku antarwarga dan tidak memberi akses rumah. Satu ajakan per alamat tiap 24 jam.</p>
    ${button('refresh', 'Perbarui daftar')}
    ${s.noInvites ? button('invites-on', 'Aktifkan ajakan') : button('invites-off', 'Matikan dan hapus ajakan masuk')}
    ${list.join('') || '<p>Belum ada tetangga yang selesai pindah.</p>'}</details></section>`
}

export function peerCommand(key: string) {
  if (key === 'invites-on' || key === 'invites-off') return { action: 'invites', value: key === 'invites-on' }
  const match = /^peer-([a-z]+)-(\d+)-(\d+)$/.exec(key)
  if (match) return { action: 'friend', value: { op: match[1], plot: Number(match[2]), ticket: Number(match[3]) } }
}
