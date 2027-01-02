import { collected, storyWindows } from '../home/festival.ts'
import type { State } from '../home/state.ts'

const stories = [
  ['Januari', 'Keranjang dari pesisir',
    'Pagi itu angin laut Tejakula merobohkan papan harga Bu Sari. Pak Harjo mengganjalnya dengan keranjang singkong kosong. Menjelang siang keranjang itu penuh lagi. Setiap warga yang lewat menitipkan satu umbi untuk dapur balai.'],
  ['April', 'Cap di bengkel',
    'Di bengkel, Pak Harjo menaruh sehelai daun singkong di atas sisa papan. Ia mengikuti tiap lekuknya dengan pahat kecil. Sore itu Bu Sari meminjam ukirannya untuk mencap bungkus keripik. Tiga hari kemudian, cap daun itu sudah sampai di pasar seberang.'],
  ['Juli', 'Bunyi dari pos ronda',
    'Ketika angin dari bukit turun ke pesisir, terdengar bunyi gemeretak di pos ronda. Pak Harjo mengangkat senter. Di balik jendela ada Bu Sari, sibuk membagi keripik terakhir supaya semua penjaga kebagian.'],
  ['Oktober', 'Tikar paling panjang',
    'Tikar di balai kurang satu depa. Warga Tejakula pun menyambungnya dengan tikar dari teras masing-masing. Saat singkong rebus diangkat dari kukusan, deretan tikar sudah mencapai warung. Bu Sari tinggal mengulurkan teko dari jendelanya.'],
]

export function storyAlbum(s: State) {
  const found = collected(s.festival)
  const pages = stories.map(([month, title, body], i) => found.includes(i)
    ? `<details><summary>${month} · ${title}</summary><p>${body}</p></details>`
    : '').join('')
  return `<details id="stories" data-found="${found.join(',')}">
    <summary>Cerita Tejakula · ${found.length}/4</summary>
    ${found.length === 4 ? '<p>Koleksi lengkap. Baca kembali keempat kisahmu.</p>' :
      '<strong>Kesempatan membuka cerita</strong><ol id="story-dates"></ol><p>Jam mengikuti perangkat. Bulan cerita mengikuti WITA.</p>'}
    ${pages}</details>`
}

const deviceDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

function duration(seconds: number) {
  const minutes = Math.ceil(seconds / 60)
  return `${Math.floor(minutes / 1440)} hari ${Math.floor(minutes / 60) % 24} jam ${minutes % 60} menit`
}

export function tickStories(at: number) {
  const album = document.getElementById('stories')
  const list = album?.querySelector('#story-dates')
  if (!album || !list) return
  const found = album.dataset.found?.split(',').filter(Boolean).map(Number) ?? []
  const windows = storyWindows(at, found)
  const tip = document.getElementById('story-tip')
  const link = document.getElementById('open-stories')
  if (tip && link && windows.length) {
    const { quarter, start, open } = windows[0]
    const month = stories[quarter][0]
    tip.textContent = open ? `Cerita ${month} tersedia. ${tip.dataset.tip}` :
      `Cerita berikutnya · ${month}. Mulai ${deviceDate.format(start * 1000)} waktu perangkat.`
    link.onclick = () => {
      album.setAttribute('open', '')
      album.querySelector('summary')?.focus({ preventScroll: true })
      album.scrollIntoView({ block: 'start' })
    }
  }
  list.innerHTML = windows.map(({ quarter, start, end, open }, index) => {
    const date = (time: number) => deviceDate.format(time * 1000)
    const countdown = index ? '' : `<span>${open ? 'Tutup' : 'Buka'} dalam ${duration((open ? end : start) - at)} nyata</span>`
    return `<li data-season="${quarter}"><strong>${stories[quarter][0]}${open ? ' · Sedang berlangsung' : ''}</strong>
      ${countdown}<span>${date(start)} – ${date(end)}</span></li>`
  }).join('')
}
