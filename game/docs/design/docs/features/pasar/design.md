# Harga pasar dan penyangga NPC

**Status:** designed · **Updated:** 2027-01-01 · [GDD](../../GDD.md)

Kerja dan ekonomi · P2

Pasar membedakan penawaran NPC dari harga yang dipilih pedagang. Kios memperlihatkan harga unit, perubahan terakhir, persediaan, biaya transaksi, serta hasil bersih. Semua nilai Rp adalah uang permainan.

## Rumus harga acuan

Hitung setiap 30 menit nyata per barang per kampung. D adalah kebutuhan sah beranggaran dalam periode, S adalah pasokan yang dapat dibeli. B adalah harga dasar. Abaikan pesanan batal, transaksi sendiri dan stok yang sudah dicadangkan.

> Harga sasaran = B × [1 + 0,4 × (D − S) / maks(1, D + S)]. Batasi hasil pada 70–140% dari B, lalu batasi perubahan ke ±10% dari harga periode sebelumnya. Bulatkan ke rupiah terdekat.

|Contoh singkong|Hasil per unit|
|---|---|
|B Rp4.000, D 90, S 30|Sasaran Rp4.800. Harga lama Rp4.000 membatasi periode ini ke Rp4.400.|
|D 30, S 90, harga lama Rp4.000|Sasaran Rp3.200. Batas perubahan menghasilkan Rp3.600.|
|D dan S sama-sama nol|Pertahankan harga lama. Saat kampung baru, mulai dari B.|

## Jaring pengaman

NPC membeli hasil pada 90% harga acuan dalam kuota anggaran. Setelah kuota habis, pembeli cadangan menerima jumlah terbatas pada nilai lebih rendah antara harga beli NPC dan 70% B. Kebutuhan pokok tersedia di koperasi pada 110% harga acuan. Bantuan balai tetap tersedia jika stok jual habis.

Harga pedagang bebas dipilih. Transaksi pemain memengaruhi stok setelah selesai. Harga yang dipasang tanpa penjualan tidak menentukan acuan. Penawaran NPC terkunci selama 30 detik nyata dan perlu disetujui lagi jika berubah.

**History** · 2027-01-01 · WargaLand v1.0
