import type { State } from '../home/state.ts'
import { rupiah } from './harvest.ts'
import { isGarden } from '../home/garden.ts'
import { isBuild } from '../home/terrace.ts'
import { terraceMessage } from './terrace.ts'
import { isVisit } from '../home/harjo.ts'
import { harjoMessage } from './harjo.ts'
import { isCare } from '../home/needs.ts'
import { needsMessage } from './needs.ts'
import { isTrade } from '../home/warung.ts'
import { warungMessage } from './warung.ts'
import { gardenMessage } from './garden.ts'
let timer = 0
export function notify(text: string) {
  const el = document.querySelector<HTMLElement>('#notice')!
  el.hidden = false
  el.textContent = text
  clearTimeout(timer)
  timer = window.setTimeout(() => (el.hidden = true), 3600)
}

const notices: Record<string, string> = {
  draftChest: 'Draf tersimpan · Peti belum dipindah',
  moveChest: 'Peti dipindah · Isi tetap sama',
  discardChest: 'Draf dibatalkan',
  friend: 'Daftar teman diperbarui',
  invites: 'Pengaturan ajakan disimpan',
  community: 'Izin kenangan kerja bakti diperbarui',
  volunteer: 'Terima kasih sudah membantu di balai',
  festival: 'Festival panen · Buku Warga diperbarui',
  contest: 'Lomba halaman · Buku Warga diperbarui',
  fair: 'Pasar malam · Buku Warga diperbarui',
  celebrate: 'Syukuran selesai · Kenangan tersimpan di Teras',
  carve: 'Papan alamat terpasang di atas pintu rumah',
  acceptSnack: 'Pak Harjo menunggu kabar dari balai',
  shareSnack: 'Satu bungkus keripik dibagikan di balai',
  finishSnack: 'Cerita tersimpan di Buku Warga',
  discover: 'Lokasi tercatat di Buku Warga',
  focus: 'Buku Warga diperbarui',
  acceptKitchen: 'Pembayaran pesanan dapur dicadangkan',
  releaseKitchen: 'Pesanan dapur dibatalkan tanpa denda',
  deliverKitchen: 'Keripik diterima Bu Sari · +Rp15.000',
  installStall: 'Lapak permanen terpasang di rumah',
  listChips: 'Keripik dititipkan',
  returnChips: 'Sisa keripik kembali ke tas',
  buyChips: '1 bungkus keripik masuk tas',
  buyOil: '1 minyak masuk dapur',
  makeChips: 'Bahan disisihkan · Produksi terjadwal',
  stopChips: 'Bahan dikembalikan',
  scheduleChain: 'Jadwal disimpan · Bahan dapur disisihkan',
  scheduleWater: 'Jadwal disimpan · Kamu boleh keluar sekarang',
  stopWater: 'Sisa jadwal dibatalkan',
}
export function savedMessage(action: string, state: State) {
  if (Object.hasOwn(notices, action)) return notices[action]
  if (['split', 'sell', 'store', 'feast'].includes(action) && state.firstHarvest)
    return `Total panen +${rupiah(state.firstHarvest.income)} · Sisa tas ${state.bag}`
  if (isGarden(action)) return gardenMessage(action, state)
  if (isBuild(action)) return terraceMessage(action, state)
  if (isVisit(action)) return harjoMessage(action, state)
  if (isCare(action)) return needsMessage(action, state)
  if (isTrade(action)) return warungMessage(action, state)
  if (action === 'goal') return `Tersimpan · Tempat ${state.goal} ditandai di halaman`
  return 'Tersimpan · ' + (state.stage === 'home' ? 'Rumahmu siap' : 'Progres diperbarui')
}

export function stopped(reason: string) {
  document.querySelector('main')!.innerHTML =
    '<h1>Koneksi terhenti</h1><p></p><button data-key="reload">Masuk kembali</button>'
  document.querySelector('main p')!.textContent = reason
}
