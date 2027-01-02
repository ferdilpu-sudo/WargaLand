import { workshop } from './plate.ts'
import { snackStory } from './snack.ts'
import { invitation } from './calendar.ts'
import { mealOptions } from './meals.ts'
import { now } from '../home/clock.ts'
import { bond, canHost, friendship, isFriend, offer, whereabouts } from '../home/harjo.ts'
import type { State } from '../home/state.ts'
import { button, icon } from './button.ts'

const lines: Record<string, string> = {
  janji: 'Singkong buat jamuan masih kamu simpan, kan? Sore nanti aku bawa alat masaknya.',
  jamuan: 'Tikar kemarin masih ada? Bu Sari kepingin ikut makan.',
  'panen-jual': 'Panen pertamamu laku, ya. Mau lihat contoh lapak? Aku punya meja bekas di bengkel.',
  'panen-simpan': 'Singkongnya kamu simpan dulu, ya. Aku ada pot nganggur, cocok buat depan rumahmu.',
  teras: 'Terasmu jadi juga. Lurus, lagi. Sore ini aku mampir, ya.',
  pesanan: 'Bu Sari cerita, pesanannya kamu antar tepat waktu. Dia senang sekali.',
  kebun: 'Kebunmu sudah dibuka. Siramnya cukup sekali, jangan sampai becek.',
  'umum-pagi-0': 'Pagi begini enak buat mengasah gergaji. Kamu mau ke mana?',
  'umum-pagi-1': 'Kayu yang lurus susah dicari. Yang bengkok kupakai buat bangku.',
  'umum-siang-0': 'Balai ini dulu dibangun ramai-ramai. Sekarang gentengnya bocor lagi.',
  'umum-siang-1': 'Kalau kerja bakti jalan lagi, sehari saja pasti beres.',
  'umum-sore-0': 'Duduk dulu. Angin sore dari laut paling pas di teras.',
  'umum-sore-1': 'Teras itu tempat tetangga mampir. Kecil juga tidak apa-apa.',
  'umum-malam-0': 'Malam ini giliranku ronda. Kampung aman, kok.',
  'umum-malam-1': 'Kopi di pos masih panas. Ambil saja satu gelas.',
}
const gifts = { lapak: 'Pasang contoh meja lapak', pot: 'Terima pot bunga' }
const hour = (n: number) => String(n).padStart(2, '0') + '.00'

export function harjoPanel(s: State) {
  const h = bond(s)
  const { place, until, minutes, period } = whereabouts()
  const gift = offer(s)
  const meal = canHost(s, now())
  const why = s.feast + s.bag < 2 ? 'perlu dua singkong' : 'tunggu sore, 16.00–21.00'
  return `<h1>Pak Harjo</h1>
    <p id="harjo-place">Di ${place} sampai ${hour(until)} · ${minutes} menit nyata.</p>
    ${h.last ? `<blockquote id="harjo-line">“${lines[h.last]}”</blockquote>` : '<p>Tukang kayu yang ingin menghidupkan lagi kerja bakti.</p>'}
    <div class="stats"><span>${friendship(h)}</span><span>Kedekatan ${Math.floor(h.closeness)}</span></div>
    ${button('chat', period === 'malam' ? 'Temani ronda sebentar' : 'Mengobrol', 'primary')}
    ${gift ? button('gift', gifts[gift]) : ''}
    ${friendship(h) === 'Sahabat' ? button('inviteGuest', 'Undang ke rumah') + button('portrait', 'Foto bersama · Pratinjau pribadi') : ''}
    ${workshop(s)}${snackStory(h)}${invitation(s, false)}
    ${button('host', meal ? 'Jamu Pak Harjo · 2 singkong' : 'Jamuan · ' + why, '', !meal)}
    ${mealOptions(s, 'host', !meal)}
    ${isFriend(h) ? '' : '<p>Menjadi teman perlu 20 kedekatan dan satu jamuan. Kedekatan tidak turun saat kamu pergi.</p>'}
    ${button('house', 'Kembali', 'link')}`
}
export const harjoEntry = () => button('harjo', icon('user') + 'Pak Harjo · ' + whereabouts().place)
export function harjoMessage(action: string, s: State) {
  if (action === 'dine') return 'Pak Harjo berbagi nasi bungkus denganmu'
  if (action === 'host') return 'Kalian makan bersama di atas tikar'
  if (action === 'gift') return bond(s).gift === 'pot' ? 'Pot bunga ada di halaman depan' : 'Contoh lapak ada di halaman depan'
  return 'Kedekatan ' + Math.floor(bond(s).closeness)
}
