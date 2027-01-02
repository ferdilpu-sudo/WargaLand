import { interior } from './interior.ts'
import { pantry } from './kitchen.ts'
import type { State } from '../home/state.ts'
import { restButton } from './needs.ts'
import { button } from './button.ts'

export function storage(s: State) {
  const can = s.stage === 'home'
  return (
    `<h1>Tas & peti</h1><p>Singkong dalam tas <b>${s.bag}</b> · Peti <b>${s.chest}</b> · Jamuan <b>${s.feast}</b></p>` +
    (can
      ? button('withdraw', 'Ambil satu dari peti', '', !s.chest) +
        button('deposit', 'Masukkan satu ke peti', '', !s.bag)
      : s.stage === 'choice'
        ? button('store', 'Simpan semua di peti', 'primary')
        : '<p>Selesaikan pengenalan untuk memindahkan barang.</p>') +
    pantry(s) + interior(s) + button('house', 'Kembali', 'link')
  )
}

export function objectPanel(id: 'bed' | 'basket', s: State) {
  const back = button('house', 'Kembali', 'link')
  switch (id) {
    case 'bed':
      return (
        '<h1>Kasur</h1>' +
        (s.spawn
          ? '<p>Titik pulang aktif. Kamu akan kembali ke sisi kasur saat masuk lagi.</p>' +
            (s.stage === 'home' ? restButton(s) : '') +
            button('return', 'Pulang ke kasur', 'primary')
          : button('spawn', 'Tetapkan titik pulang', 'primary')) +
        back
      )
    case 'basket':
      return (
        '<h1>Keranjang panen</h1><p>Enam singkong siap dipindahkan ke tas.</p>' +
        button('take', 'Ambil enam singkong', 'primary') +
        back
      )
  }
}
