# Usaha rumahan dan arus uang

**Status:** designed · **Updated:** 2027-01-01 · [GDD](../../GDD.md)

Kerja dan ekonomi · P2–P3

Pemain boleh menjual ke warung sejak awal, memakai meja pasar umum setelah memenuhi pesanan pertama, lalu membuka lapak permanen di rumah level 4. Tampilan dari jalan menunjukkan jenis dagangan dan status buka tanpa menampilkan saldo.

## Contoh satu batch keripik

Satu dapur mengolah dua singkong dan satu minyak menjadi dua bungkus keripik. Nilai singkong di bawah memakai harga pengganti. Pemain perlu menghitung nilai hasil kebun sendiri agar bisa membandingkan produksi dengan penjualan mentah.

|Komponen|Perhitungan|Nilai|
|---|---|---|
|Singkong|2 × Rp4.000|Rp8.000|
|Minyak|1 × Rp2.000|Rp2.000|
|Penjualan|2 × Rp7.500|Rp15.000|
|Biaya pasar|5% dari penjualan|Rp750|
|Laba sebelum tenaga|Rp15.000 − Rp10.000 − Rp750|Rp4.250|

## Alur titip jual

Kunci jumlah barang di lapak, tampilkan harga per unit dan minta konfirmasi. Saat pembeli setuju, periksa stok dan saldo terbaru. Serahkan barang, bayar penjual dan catat biaya dalam satu transaksi. Penjual dapat menarik sisa stok kapan saja. Lapak tetap berfungsi saat pemilik keluar.

## Menjaga ekonomi

Uang baru berasal dari anggaran NPC dan kontrak publik. Transaksi pemain memindahkan saldo. Bahan bangunan NPC, biaya lapak dan jasa tukang menyerap uang. Pantau perubahan harga kebutuhan pokok, median pendapatan bersih per menit aktif dan jumlah panen yang diperlukan untuk membeli teras.

> Uji • Jika dua pembeli memilih bungkus terakhir, hanya satu yang membayar. Jika jaringan putus setelah pembayaran, struk yang sama muncul saat masuk ulang.

**History** · 2027-01-01 · WargaLand v1.0
