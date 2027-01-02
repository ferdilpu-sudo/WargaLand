import { collected } from '../home/festival.ts'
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
    : `<p>${month} · Ikut festival tanggal 1–7 WITA untuk membuka cerita.</p>`)
  return `<details id="stories"><summary>Cerita Tejakula · ${found.length}/4</summary>${pages.join('')}</details>`
}
