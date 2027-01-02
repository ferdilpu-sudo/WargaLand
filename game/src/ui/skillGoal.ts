import { skillGoal, type Skill } from '../home/skills.ts'
import type { State } from '../home/state.ts'
import { button } from './button.ts'

function training(s: State, key: Skill) {
  if (s.job) return 'Selesaikan tugas bangunan yang sedang berjalan.'
  switch (key) {
    case 'farming':
      if (!s.garden) return s.goal === 'kebun' ? 'Buka kebun percobaan di halaman rumah lalu tanam singkong.' :
        'Pilih rencana Kebun di atas Buku Warga, lalu buka kebun di halaman rumah.'
      return 'Tanam, siram atau panen singkong. Kamu juga bisa menjadwalkan penyiraman.' + button('go-garden', 'Latihan di kebun')
    case 'cooking':
      return s.bag + s.chest >= 2 ?
        'Masak dua singkong dari peti atau tas. Produksi keripik di Agenda juga memberi XP saat selesai.' + button('needs', 'Masak di Kondisi') :
        'Siapkan dua singkong di tas atau peti untuk memasak di Kondisi.'
    case 'trading':
      return 'Penuhi pesanan singkong Bu Sari. Jika belum pernah menjual singkong, jual dahulu di warung.' +
        button('go-warung', 'Lihat pesanan Bu Sari')
    case 'carpentry':
      return 'Kerjakan sendiri bagian teras atau bantu proyek tetangga. Tugas tukang NPC tidak memberi XP.' +
        button('go-help', 'Cari proyek tetangga')
    case 'exploration':
      return 'Kunjungi lokasi baru. Temui Pak Harjo pada waktu berbeda atau mandi di sumur.' + button('map', 'Lihat rute desa')
  }
}

export function skillAdvice(s: State, key: Skill) {
  const { count, target } = skillGoal(s, key)
  return `<div id="skill-goal"><p>${target - count} XP lagi. ${training(s, key)}</p></div>`
}
