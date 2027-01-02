import { rank, rewards } from '../home/skills.ts'
import type { State } from '../home/state.ts'

function meter(label: string, points: number | undefined) {
  const { xp, level, floor, next } = rank(points)
  const bar = next
    ? `<progress aria-label="${label} menuju tingkat ${level + 1}" max="${next - floor}" value="${xp - floor}"></progress>
       <small>${next - xp} XP lagi ke tingkat ${level + 1}</small>`
    : '<small>Tingkat tertinggi</small>'
  return `<div class="skill"><b>${label} · Tingkat ${level}</b><span>${xp} XP</span>${bar}</div>`
}

export function skills(s: State) {
  return `<section id="skills" aria-label="Keahlian">
    ${meter('Berdagang', s.xp?.trading)}
    ${meter('Memasak', s.xp?.cooking)}
    ${meter('Bertani', s.xp?.farming)}
    ${meter('Pertukangan', s.xp?.carpentry)}
    ${meter('Menjelajah', s.xp?.exploration)}
    <details><summary>Cara mendapat XP</summary>
    <p>Aktif +${rewards.active} XP · Agenda +${rewards.scheduled} XP per tugas selesai.</p>
    <p>Berdagang · Antar pesanan Bu Sari atau jual keripik ke pembeli baru. Titipan otomatis memberi XP Agenda setelah dibeli. Tingkat 2 membuka riwayat penjualan di meja pasar dan label rak di Tas.</p>
    <p>Memasak · Masak singkong langsung atau selesaikan produksi keripik di Agenda. Tingkat 2 membuka variasi lauk di Kondisi dan penyajian jamuan di Pak Harjo.</p>
    <p>Bertani · Tanam, siram atau panen. Tindakan massal dihitung sekali. Tiap tugas siram di Agenda yang berhasil memberi 3 XP. Tingkat 2 membuka pola tanam.</p>
    <p>Menjelajah · Temukan lokasi baru. Setiap tempat memberi XP sekali.</p>
    <p>Pertukangan · Selesaikan tahap rumah inti atau bagian teras sendiri maupun di rumah tetangga. Bantuan instan dan tukang NPC tidak memberi XP. Tingkat 2 membuka modul dan ukiran teras.</p></details>
  </section>`
}
