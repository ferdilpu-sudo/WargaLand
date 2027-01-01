# Dunia bersama dan penyimpanan

**Status:** designed · **Updated:** 2027-01-01 · [GDD](../../GDD.md)

Produksi dan pengujian · P0–P4

Rancangan teknis untuk browser Three.js dan Cloudflare. Gunakan Workers untuk permintaan, Durable Objects untuk koordinasi ruang kampung, D1 untuk catatan persisten dan penyimpanan objek untuk aset. Ini usulan arsitektur, belum menjadi laporan implementasi.

|Data|Sumber keputusan dan aturan|
|---|---|
|Akun dan rumah|Identitas stabil, pemilik, kavling unik, versi denah, akses tamu. Nama tampilan tidak dipakai sebagai kunci kepemilikan.|
|Dompet dan stok|Catatan transaksi, item, jumlah tersedia, reservasi dan bukti pembayaran. Saldo serta stok tidak boleh negatif.|
|Kegiatan|Kontrak, waktu mulai dan selesai, pemilik, tahapan, hasil dan ID klaim. Hitung progres dari waktu server saat dibaca.|
|Sosial|Hubungan, persetujuan, blokir, keluarga, ingatan NPC dan agenda pribadi. Kirim hanya data yang boleh dilihat penerima.|
|Kampung|Lokasi pemain, peristiwa publik, proyek dan suara. Pisahkan posisi sementara dari transaksi yang harus bertahan.|

## Contoh pembelian terakhir

Klien mengirim ID tindakan, versi penawaran dan jumlah. Server memeriksa izin, saldo dan stok terkini. Dalam satu transaksi persisten, kurangi stok dan saldo, serahkan barang, catat pembayaran serta biaya. Sesudah berhasil, siarkan perubahan ke pelanggan terkait. Percobaan ulang ID sama mengembalikan struk yang sama.

## Pemulihan koneksi

Gunakan nomor urut peristiwa dan kirim perubahan yang terlewat. Jika terlalu jauh tertinggal, kirim keadaan terkini. Saat dua perangkat mengedit rumah, draf lama tetap tersedia sebagai salinan. Satu akun hanya memiliki satu sesi aktif yang boleh mengubah dunia.

> Migrasi • Pertahankan ID warga, alamat, inventaris dan akses undangan lama. Uji migrasi pada salinan data dengan pemeriksaan jumlah objek sebelum dan sesudah.

**History** · 2027-01-01 · WargaLand v1.0
