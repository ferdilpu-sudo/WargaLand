# WargaLand · Pulang

Satu sesi warga baru di Tejakula, Bali. Jalankan dari checkout yang memuat ASSETS. Gunakan Node 24, npm, shell POSIX dan browser WebGL 2.

```sh
cd game
npm ci
npm run migrate
npm run check
npm run dev
```

Buka http://127.0.0.1:8792/ di mesin pengembang. Wrangler lokal menyajikan hasil build terakhir. Jalankan ulang `npm run build` setelah mengubah klien. Migrasi hanya untuk D1 lokal dalam .wrangler. ID database konfigurasi hanya berlaku untuk pengujian lokal. Build Worker memakai dry run.

## Mainkan

1. Buka Peta untuk melihat atlas dan pilih penanda untuk kembali. Pilih alamat kosong, lalu klaim. Klaim bertahan di database pengembangan.
2. Ketuk tanah atau gunakan panah untuk menggeser rumah. R memutar dan Ctrl+Z membatalkan. Pilih pintu dan kusen. Denah di luar batas tidak bisa disetujui.
3. Periksa biaya sebelum mengunci denah. Ketuk tanda kuning atau gunakan tombol untuk memasang fondasi dan struktur. Pilih arah atap dan warna cat.
4. Tetapkan kasur. Ambil enam singkong dan bagi antara penjualan, peti dan persiapan jamuan. Pilih kebun atau teras di Agenda.
5. Berjalan dengan WASD atau ketuk tanah di dalam pagar. Gunakan Q/E untuk memutar kamera. Gulir atau cubit untuk zoom. Coba tombol dalam/luar dan Pulang ke kasur.
6. Muat ulang di profil browser yang sama. Sesi baru mengambil alih akses tulis. Profil lain mendapat identitas uji terpisah kecuali dihubungkan dengan kode dari Tas. Jika cookie terhapus, hubungkan lagi dari perangkat lain yang masih aktif.

## Verifikasi

`npm run check` menjalankan ESLint, pemeriksaan impor dan siklus, TypeScript, tes domain dan SQLite, ekstraksi atlas, Vite dan bundling Worker. `npm run e2e` memerlukan build dan Chromium di /usr/bin/chromium atau variabel CHROMIUM_PATH. Playwright menjalankan server sendiri di port 8794 dengan D1 sementara dan menyimpan gambar di test-results.

[Aplikasi dan batas uji](docs/p0-01.md) · [Audit dan roadmap](docs/audit.md) · [GDD v1.0](docs/design/docs/GDD.md)

Saat server lokal aktif di port 8792, jalankan `node scripts/profile.mjs` di terminal lain untuk mengukur 20 interval frame WebGL pada layar awal di Chromium dengan SwiftShader. Gunakan perangkat fisik untuk keputusan performa rilis.

## Avatar dan versi offline

Pilih Perempuan atau Laki-laki saat memilih kavling atau lewat Tas. Tekan Lihat untuk mendekatkan kamera dan tekan lagi untuk kembali. Anak yang berjalan di jalan depan adalah NPC. Peta regional dimuat saat pertama kali dibuka.

`npm run offline` membuat ulang offline/WargaLand-Pulang.html dengan aset tertanam. Gunakan browser WebGL 2 yang mendukung DecompressionStream dan penyimpanan lokal. Identitas offline mengikuti penyimpanan browser untuk lokasi file tersebut. Mengganti nama atau lokasi berkas dapat memisahkan simpanan. Data offline terpisah dari D1.

`node scripts/profile.mjs --mobile` mengukur viewport 390 × 844 dengan cache kosong, jaringan 10 Mbps dan latensi 150 ms. [Catatan optimasi dan hasil uji](docs/p0-02.md).

## Tur 30 rumah

Buka **Peta → Tur 30 rumah** untuk melihat tiga jalan di Tejakula. Tekan **Akhiri tur** untuk kembali ke kavling. Rumah contoh memakai posisi kavling atlas dan denah inti. Tur tidak mengubah data D1 maupun simpanan offline.

Untuk mengulang pengukuran, jalankan server lokal hasil build terbaru. Dari terminal kedua di game/ jalankan salah satu perintah berikut.

```sh
npm run tour -- --mobile
npm run tour
```

Masing-masing menguji kamera bergerak selama lima menit. Gunakan satu pengukuran dalam satu waktu. Hasil JSON dan gambar tersimpan sebagai tour-mobile atau tour-desktop. Gunakan RESULT untuk mengganti awalan nama. SECONDS_TO_TEST dapat mempersingkat uji awal. Uji singkat belum memenuhi durasi GDD. Skrip mengembalikan kode keluar gagal bila rata-rata di bawah 30 FPS, kamera tidak bergerak atau ada error browser.

[Pengukuran Update 03](docs/p0-03.md)

## Jalan bersama · P0 Update 04

Di aplikasi online, tetapkan titik pulang di kasur lalu pilih **Peta → Jalan bersama · online**. Avatar kuning milikmu. Tekan ← atau → untuk terus berjalan dan **Diam** untuk berhenti. Di desktop bisa juga menahan A atau D. **Keluar** menutup sesi jalan. Rumah yang ditampilkan berasal dari kavling dengan titik pulang. HTML offline tetap menyediakan tur contoh saja.

Setelah `npm run build`, jalankan `npm run active -- --mobile` dari game/ untuk uji lima menit. Hapus argumen `--mobile` untuk viewport desktop. Perintah menjalankan Wrangler lokal di port 8796 dengan D1 sementara. Satu Chromium dan 29 klien WebSocket memakai API permainan untuk membuat rumah, masuk dan berjalan. Gunakan `RESULT=/tmp/kampung` untuk nama keluaran JSON dan JPEG. Jalankan terpisah dari build dan tes lain untuk menghindari perebutan CPU. [Metode dan hasil](docs/p0-04.md).

## Pemulihan koneksi · P0 Update 05

Saat jaringan kembali, Jalan bersama membuka ulang koneksi dan avatar menunggu di depan kavling. Pilih arah untuk berjalan lagi. Jika perangkat lain mengambil alih sesi, muat ulang untuk masuk kembali. Jalankan `npm run e2e -- tests/recovery.spec.ts` sesudah build untuk [menguji pemulihan dan konfirmasi penjualan](docs/p0-05.md).

## Waktu masuk · Update 06

Sesudah build, jalankan `npm run e2e -- tests/startup.spec.ts --repeat-each=3`. Enam percobaan mengukur waktu sampai avatar tampil dan Agenda merespons sentuhan pada 10 Mbps. [Metode, batas dan hasil](docs/p0-06.md).

## Batas kavling · Update 07

Di **Atur rumah inti**, pilih **Dekat jalan** lalu geser satu petak ke depan. Tekan **Tunjukkan** untuk melihat petak bergaris. **Kembali** menutup denah, sedangkan **Geser & simpan** memindahkan rumah ke posisi terdekat yang sah. [Aturan dan pengujian](docs/p0-07.md).

## Pengukuran Android · Update 08

Jalankan `npm run pixel` untuk regresi profil Pixel 7 pada Chromium lokal atau `npm run android` dengan perangkat uji khusus yang terhubung lewat ADB. Keduanya memakai D1 sementara, enam pengukuran masuk dan tur lima menit dengan 30 pemain. [Prasyarat, metode dan status validasi](docs/p0-08.md).

## Kontrol kamera · Update 09

Di kavling, geser dengan dua jari untuk menggerakkan kamera, cubit untuk zoom, atau seret tombol kanan tetikus untuk memutar. Ketuk tanah satu kali untuk memilih posisi. [Pengujian gestur dan penyimpanan](docs/p0-09.md).

## Pratinjau jalur · Update 10

Pada layar Rumah, ketuk tujuan atau tahan untuk melihat jalur dan jarak. Lepaskan untuk berjalan. Geser jari atau sentuhkan jari kedua untuk membatalkan. Kontrol desktop mendukung klik, tahan dan WASD. [Aturan dan pengujian](docs/p0-10.md).

## Jalur tanpa menahan jari · Update 11

Tekan **Jalur** di dekat kontrol kamera, ketuk tanah untuk melihat rute, lalu pilih **Jalan** atau **Batal**. Tujuan bisa diubah sebelum berangkat. [Panduan dan pengujian](docs/p0-11.md).

## Interaksi rumah · Update 12

Sesudah rumah berdiri, ketuk atau klik kasur, keranjang panen, peti, ambang pintu atau jembatan kavling. Tekan **F** untuk memilih objek terdekat. Karakter berjalan mendekat, lalu kamu memilih tindakan di panel. [Penggunaan dan pengujian](docs/p0-12.md).

## Kurangi gerakan · Update 13

Di **Tas → Gerakan**, pilih **Ikuti perangkat**, **Kurangi gerakan**, atau **Penuh**. Mode terbatas menghentikan gerak kamera otomatis saat tur, jalan santai anak di jalan kampung dan animasi tombol. Pilihan disimpan di browser. [Panduan dan pengujian](docs/p0-13.md).

## Keterbacaan · Update 14

Buka **Tas → Ukuran teks** untuk memilih 100%, 125%, atau 150%. Pada layar kecil, gulir panel untuk melihat tindakan berikutnya. Pilihan tersimpan di browser dan berlaku juga di edisi offline. [Pengujian tata letak](docs/p0-14.md).

## Keyboard · Update 15

Pakai **Tab** dan **Shift+Tab** untuk berpindah kontrol, lalu **Enter** untuk memilih. Fokus tetap pada tombol setelah menggeser rumah. [Panduan editor](docs/p0-15.md).

## Bandingkan halaman · Update 16

Di **Atur rumah inti**, bandingkan **Dekat jalan** dan **Agak mundur**. Denah kecil menampilkan rumah dari atas dengan jalan di bawah. Putar rumah untuk melihat perubahan kedalaman halaman sebelum memilih. [Panduan pratinjau](docs/p0-16.md).

## Agenda Pulang · Update 17

Buka **Agenda** untuk melihat enam tahap pengenalan dan tindakan yang tersisa. Pilih **Lanjutkan** untuk kembali ke langkah aktif. Sesudah pengenalan, kamu bisa mengubah pilihan teras atau kebun di Agenda. [Panduan progres](docs/p0-17.md).

## Bangun per bagian · Update 18

Ketuk penanda kuning satu per satu untuk memasang empat patok dan empat panel. Gunakan **Pasang satu patok** atau **Pasang satu panel** jika sasaran tertutup dinding. **Lengkapi patok** dan **Lengkapi panel** menyelesaikan sisa tahap saat ini. [Panduan pembangunan](docs/p0-18.md).

## Pratinjau atap · Update 19

Pilih **Memanjang** atau **Melintang** untuk membandingkan arah bubungan pada rumah 3D. Tekan **Pasang genteng** untuk menyimpan pilihan dan lanjut ke pengecatan. [Panduan atap](docs/p0-19.md).

## Sentuhan akhir · Update 20

Pilih **Krem**, **Mint** atau **Persik** untuk melihat dinding, kusen dan papan alamat di rumah. Tekan **Terapkan cat** untuk mengecat seluruh rumah dan masuk ke tahap kasur. [Panduan finishing](docs/p0-20.md).

## Panduan perabot · Update 21

Tanda kuning di lantai menunjukkan perabot untuk langkah berikutnya. Di panel **Rumah**, pilih **Dekati kasur**, **Dekati keranjang** atau **Dekati peti**. Setelah karakter tiba, pilih tindakan yang diinginkan. [Panduan perabot](docs/p0-21.md).

## Pembagian panen · Update 22

Sesudah mengambil singkong, buka **Bagi singkong sendiri**. Pilih jumlah yang dijual dan disisihkan untuk jamuan. Sisa masuk peti setelah konfirmasi. Periksa pendapatan serta saldo akhir sebelum menyimpan. Ringkasan panen bisa dibuka lagi di **Tas**. [Panduan transaksi](docs/p0-22.md).

## Letak teras dan kebun · Update 23

Di **Rencana berikutnya**, pilih **Teras** atau **Kebun** untuk melihat letaknya di halaman, lalu konfirmasi. Patok kuning menandai rencana yang tersimpan. Ganti pilihan lewat **Agenda**. [Panduan rencana](docs/p0-23.md).

## Lanjut di perangkat lain · Update 24

Jalankan `npm run migrate` setelah memperbarui. Di perangkat lama buka **Tas → Buat kode**, lalu masukkan kode itu di layar pilih kavling pada perangkat baru. **Putuskan perangkat lain** mencabut akses perangkat yang hilang. [Panduan dan aturan](docs/p0-24.md).

## Undangan · Update 25

Jalankan migrasi setelah memperbarui. `npm run invite -- 7` membuat undangan untuk kavling 7. Pemain memasukkannya di **Punya undangan?** pada layar pilih kavling. Ubah `REGISTRATION` menjadi `invite` di `wrangler.jsonc` untuk menutup pendaftaran umum. [Panduan pengelola](docs/p0-25.md).

## Jam dan kebun · Update 26

P1 dimulai. Semua pemain berbagi jam kampung, satu hari 30 menit nyata. Setelah memilih rencana kebun, buka kebun percobaan lalu tanam, siram dan panen enam petak. [Catatan](docs/p1-26.md).

## Warung Bu Sari · Update 27

Jalankan migrasi setelah memperbarui. Jual hasil kebun atau antar pesanan lima singkong lewat **Warung Bu Sari** di layar Rumah. Stok warung dipakai bersama satu kampung. [Catatan](docs/p1-27.md).

## Kondisi · Update 28

Kenyang, energi, kebersihan dan suasana hati turun saat bermain aktif. Pulihkan lewat **Kondisi** di layar Rumah. Balai selalu gratis. [Catatan](docs/p1-28.md).

## Pak Harjo · Update 29

Pak Harjo berpindah mengikuti jam kampung dan mengingat panen pertamamu. Ajak mengobrol atau jamu pada sore hari. [Catatan](docs/p1-29.md).

## Teras · Update 30

Jalankan migrasi setelah memperbarui. Pilih rencana teras, periksa biaya, lalu kerjakan sendiri atau serahkan tugas ke tukang. [Catatan](docs/p1-30.md).

## Bantuan tetangga · Update 31

Jalankan migrasi setelah memperbarui. Pemilik mengundang tetangga dari layar Teras. Tetangga mengambil tugas lewat **Bantu tetangga**. [Catatan](docs/p1-31.md).

## Kampung · Update 32

Ketuk tanah untuk berjalan, juga ke luar pagar. Ketuk tanaman, warga atau bangunan untuk memakainya. Tidak ada migrasi baru. [Catatan](docs/p1-32.md).

## P2 · Mencari nafkah · Laporan pertama

Sesudah menetapkan titik pulang, buka **Agenda** untuk memeriksa penjualan panen pertama dan sisa singkong. [Catatan P2](docs/p2-01.md).

## P2 · 02 · Pasar singkong bersama

Dalam permainan online, buka **Warung Bu Sari**. Periksa stok dan harga, jual singkong dari tas atau beli satu dari koperasi. Gunakan **Perbarui harga dan stok** saat penawaran berakhir. Pesanan lima singkong yang sudah diterima tetap dibayar sesuai kesepakatan selama satu jam nyata. [Aturan, migrasi dan pengujian](docs/p2-02.md).

## P2 · Update 03 · Penyiraman terjadwal

Tanam singkong dan buka **Agenda** sebelum menyiram. Pilih satu sampai tiga petak kering, periksa urutan dan durasi, lalu tekan **Simpan jadwal**. Setiap petak memerlukan lima menit nyata. Setelah kembali, buka laporan dari **Rumah** untuk memeriksa hasil atau membatalkan sisa jadwal. [Cakupan dan pengujian](docs/p2-03.md).

## P2 · Update 04 · Dapur keripik

Beli minyak di **Warung Bu Sari** seharga Rp2.000. Buka **Agenda**, cek dua singkong di peti atau tas dan pilih **Olah 2 bungkus**. Lihat hasil setelah sepuluh menit nyata di **Tas**. [Aturan produksi dan pemulihan](docs/p2-04.md).

## P2 · Update 05 · Meja pasar umum

Setelah migrasi lokal sampai `0008_tables.sql`, buka **Warung Bu Sari** dalam permainan online. Selesaikan satu pesanan Bu Sari, ambil keripik dari peti ke tas, lalu tentukan jumlah dan harga di **Meja pasar umum**. Pembeli bisa langsung memilih satu bungkus di meja warga lain. [Transaksi dan pengujian](docs/p2-05.md).

## P2 · Update 06 · Titip jual di Agenda

Simpan jadwal satu petak, lalu pilih **Olah lalu titip jual** dan konfirmasi harga per bungkus. Dua bungkus akan dititipkan setelah penyiraman dan produksi selesai. [Urutan, pembatalan dan pemulihan](docs/p2-06.md).

## P2 · Update 07 · Laporan titipan otomatis

Di **Agenda**, lihat jumlah terjual, sisa di meja, barang yang ditarik, dan uang masuk dari titipan otomatis terakhir. [Laporan ringkas](docs/p2-54.md).

## P2 · Update 08 · Lapak permanen rumah level 4

Selesaikan lima pesanan Bu Sari. Di **Warung → Meja pasar umum**, pilih **Pasang lapak permanen**. Kelola titipan dari Rumah. Lihat kios dan statusnya di **Peta → Jalan bersama**. [Panduan lapak](docs/p2-08.md).

## P2 · Update 09 · Belanja dari jalan

Buka **Peta → Jalan bersama → Lihat lapak** untuk melihat lapak keripik tetangga yang buka dan membeli langsung. Pemilik bisa mengelola stok melalui **Rumah → Kelola lapak keripik**. [Panduan belanja](docs/p2-09.md).

## P2 · Update 10 · Pesanan dapur dan progres rumah

Terapkan migrasi 0009 lewat `npm run migrate` untuk D1 lokal. Buka **Warung → Pesanan dapur Bu Sari**, terima pesanan, lalu antar dua bungkus dari tas. Pesanan kebun, pesanan dapur dan pembeli keripik berbeda dihitung bersama untuk lapak level 4. [Aturan dan pengujian](docs/p2-10.md).

## P2 · Update 11 · Buku Warga

Di **Agenda → Buku Warga**, pilih satu tujuan usaha. Ganti atau lepas fokus kapan saja. Progres tetap mengikuti kiriman, pelanggan dan lapak yang sebenarnya. [Panduan tujuan](docs/p2-11.md).

## P2 · Update 12 · Keahlian Berdagang dan Memasak

Terapkan migrasi 0010 setelah 0009. Di **Agenda → Buku Warga**, periksa tingkat, XP dan jarak ke tingkat berikutnya. [Aturan XP](docs/p2-12.md).

## P2 · Update 13 · Bertani dan pola tanam

Tanam, siram dan panen untuk meningkatkan keahlian Bertani di Buku Warga. Pada tingkat 2, buka **Kebun → Simpan pola petak terisi**. Setelah panen, gunakan pola untuk menanam kembali hanya di petak kosong yang tersimpan. [Panduan Bertani](docs/p2-13.md).

## P2 · Update 14 · Pertukangan dan pembangunan rumah

Di **Agenda → Buku Warga**, pantau empat tahap rumah inti, proyek teras, pekerjaan yang sedang diambil dan XP Pertukangan. [Aturan pembangunan](docs/p2-14.md).

## P2 · Update 15 · Modul dan ukiran teras

Setelah meresmikan teras dan mencapai Pertukangan tingkat 2, buka **Teras → Modul teras**. Pilih warna dan ukiran, simpan satu kombinasi, lalu pasang kembali kapan saja. [Panduan modul](docs/p2-15.md).

## P2 · Update 16 · Menjelajah

Buka **Agenda → Buku Warga → Album temuan** untuk melihat lokasi yang sudah ditemukan dan waktu kunjungan pertama. Setiap lokasi baru memberi 10 XP Menjelajah. [Panduan penemuan](docs/p2-16.md).

## P2 · Update 17 · Penanda rute desa

Buka **Peta → Rute desa** atau masuk dari Album temuan. Pada tingkat 2 Menjelajah, pilih nama tempat yang pernah ditemukan untuk berjalan kembali ke sana. [Panduan rute](docs/p2-17.md).

## P2 · Update 18 · Lauk dan jamuan

Pada Memasak tingkat 2, pilih lauk di **Kondisi** atau cara menyajikan jamuan di **Pak Harjo**. [Panduan hidangan](docs/p2-18.md).

## P2 · Update 19 · Berdagang

Terapkan migrasi 0011 setelah 0010. Berdagang tingkat 2 membuka **Warung → Meja pasar umum → Riwayat penjualan** online dan label tambahan di **Tas → Persediaan dapur**. [Laporan ringkas](docs/p2-54.md).

## P2 · Update 20 · Undangan makan harian

Setelah mengobrol atau menjamu Pak Harjo, buka **Agenda → Buku Warga → Pak Harjo** untuk melihat jadwalnya. Saat menjadi Teman, temui beliau untuk menerima [undangan makan harian](docs/p2-20.md).

## P2 · Update 21 · Kudapan kerja bakti

Sebagai Teman Pak Harjo, terima permintaan sukarela, bagikan satu bungkus keripik di balai, lalu kembali kepada beliau. **Sahabat** terbuka setelah cerita selesai dan kedekatan mencapai 50. [Panduan cerita](docs/p2-21.md).

## P2 · Update 22 · Ukir papan bersama

Sebagai Sahabat, temui Pak Harjo untuk mengukir papan alamat rumah. Pilih **Kembang melati**, **Ombak Tejakula** atau **Polos**. [Panduan papan](docs/p2-22.md).

## P2 · Update 23 · Foto bersama

Buka **Pak Harjo → Foto bersama** setelah menjadi Sahabat. Periksa kartu dan pilih **Unduh PNG** untuk menyimpannya di perangkat. [Panduan foto](docs/p2-23.md).

## P2 · Update 24 · Kunjungan Sahabat

Di **Agenda → Buku Warga → Pak Harjo**, pilih **Undang Pak Harjo ke rumah**. Izin hanya berlaku selama adegan pribadi dibuka. [Panduan kunjungan](docs/p2-24.md).

## P2 · Update 25 · Syukuran teras

Setelah teras diresmikan, buka **Teras → Syukuran teras**. Pilih satu tamu dan satu hidangan dari tas. Foto kenangan dapat diunduh kapan saja. [Panduan syukuran](docs/p2-25.md).

## P2 · Update 26 · Pasar malam Tejakula

Buka **Agenda → Buku Warga → Pasar malam**. Bagikan satu bungkus keripik dari tas saat pasar buka untuk memperoleh lampion rumah. [Jadwal dan aturan](docs/p2-26.md).

## P2 · Update 27 · Papan kenangan kampung

Di **Agenda → Buku Warga → Papan kenangan kampung** online, pilih apakah alamat kavling dan tanggal pasar terakhirmu boleh dilihat warga setelah acara. [Panduan izin dan penarikan](docs/p2-27.md).

## P2 · Update 28 · Lomba halaman

Buka **Agenda → Buku Warga → Pasar malam → Lomba halaman** untuk melihat perkiraan nilai kebun atau teras. Ikut saat pasar buka dan pasang pita rekor di pintu rumah. [Aturan lomba](docs/p2-28.md).

## P2 · Update 29 · Kerja bakti balai

Buka **Agenda → Buku Warga → Kerja bakti balai** atau datangi balai saat pasar malam. Pilih menyapu atau menyumbang keripik sekali tiap pekan. [Panduan kerja bakti](docs/p2-29.md).

## P2 · Update 30 · Festival panen Tejakula

Buka **Agenda → Buku Warga → Festival panen Tejakula**. Bagikan satu singkong dari tas untuk membuka hiasan daun emas di papan rumah. [Jadwal dan aturan](docs/p2-30.md).

## P2 · Update 31 · Cerita Tejakula

Di **Buku Warga → Festival panen Tejakula → Cerita Tejakula**, baca ulang kisah yang kamu buka saat ikut festival. Ada empat kisah yang kembali setiap tahun. [Panduan koleksi](docs/p2-31.md).

## P2 · Update 32 · Kalender cerita

Di **Agenda → Buku Warga → Festival panen Tejakula → Cerita Tejakula**, lihat kesempatan terdekat untuk membuka cerita yang belum terkumpul. [Panduan kalender](docs/p2-32.md).

## P2 · Update 33 · Hari ini di Tejakula

Setelah menetap, buka **Agenda → Buku Warga** untuk melihat hasil siap ambil, acara yang berlangsung, dan undangan makan. Satu tombol mengantar ke kegiatan yang tersedia. [Panduan ringkasan](docs/p2-33.md).

## P2 · Update 34 · Kenangan festival panen

Di **Agenda → Buku Warga → Papan kenangan kampung**, pilih apakah warga berkavling boleh melihat keikutsertaanmu setelah festival selesai. [Panduan izin festival](docs/p2-34.md).

## P2 · Update 35 · Kenangan lomba halaman

Bagikan keikutsertaan lomba halaman melalui **Papan kenangan kampung**. Nilai dan rekor tetap pribadi. [Panduan izin lomba](docs/p2-35.md).

## P2 · Update 36 · Kenangan kerja bakti

Setelah membantu di balai, kamu bisa berbagi kenangan lewat **Papan kenangan kampung**. Tugas dan poin kerukunan tetap pribadi. [Panduan izin kerja bakti](docs/p2-36.md).

## P2 · Update 37 · Kalender mingguan Tejakula

Lihat jadwal pasar malam, lomba halaman dan kerja bakti di **Agenda → Buku Warga**. Balai juga menampilkan hitung mundur kerja bakti. [Panduan kalender mingguan](docs/p2-37.md).

## P2 · Update 38 · Tujuan koleksi cerita

Pilih **Kumpulkan empat cerita Tejakula** di Buku Warga untuk melihat progres dan jadwal cerita yang masih kurang. [Panduan tujuan koleksi](docs/p2-38.md).

## P2 · Update 39 · Tujuan kerja bakti

Pilih **Ikut kerja bakti tiga kali** di Buku Warga untuk melihat progres dan kesempatan berikutnya. Pekannya boleh berjeda. [Panduan tujuan kerja bakti](docs/p2-39.md).

## P2 · Update 40 · Berteman dengan Pak Harjo

Buka **Agenda → Buku Warga → Pilih tujuan pribadi** untuk mengikuti perkembangan kedekatan dan menyiapkan jamuan sore. [Panduan pertemanan](docs/p2-40.md).

## P2 · Update 41 · Menjadi Sahabat Pak Harjo

Setelah berteman, pilih **Menjadi Sahabat Pak Harjo** di Buku Warga. Ikuti petunjuk untuk menyiapkan keripik dan menuntaskan cerita di balai. [Panduan Sahabat](docs/p2-41.md).

## P2 · Update 42 · Tujuan keahlian

Pilih keahlian di **Agenda → Buku Warga** untuk melihat sisa XP menuju tingkat 2 dan saran latihan. [Panduan tujuan keahlian](docs/p2-42.md).

## P2 · Update 43 · Tabungan bahan teras

Pilih **Tabungan bahan teras** di Buku Warga untuk membandingkan saldo dengan biaya bahan yang masih kurang. [Panduan tabungan](docs/p2-43.md).

## P2 · Update 44 · Navigasi Agenda

Setelah menetap, buka **Agenda** untuk langsung menuju dapur atau penyiraman. Tombol keluar tetap terlihat saat menggulir. [Panduan Agenda](docs/p2-44.md).

## P2 · Update 45 · Laporan tugas Agenda

Buka **Agenda → Hasil terakhir per kegiatan** untuk memeriksa penyiraman, hasil dapur dan titipan otomatis. [Panduan laporan](docs/p2-45.md).

## P2 · Update 46 · Pratinjau titip jual

Di **Agenda → Dapur**, periksa waktu total, biaya pasar maksimal dan penerimaan jika kedua bungkus terjual. [Panduan pratinjau](docs/p2-46.md).

## P2 · Update 47–51 · Titipan dan riwayat penjualan

Sejak Update 54, pemain menentukan harga dan menilai laba sendiri. Pratinjau menunjukkan uang masuk jika semua terjual dan biaya pasar. Berdagang tingkat 2 membuka riwayat lima penjualan terakhir di Warung dan lapak sendiri.

## P2 · Update 52 · Perkiraan panen untuk teras

Pilih **Agenda → Buku Warga → Tabungan bahan teras** untuk melihat berapa singkong yang perlu dijual dan berapa putaran panen tambahan yang dibutuhkan. [Panduan panen](docs/p2-52.md).

## P2 · Update 53 · Perbandingan biaya tukang

Buka **Tabungan bahan teras → Bandingkan biaya tukang** untuk menghitung sisa dana dan kebutuhan panen untuk tiap pilihan pembagian kerja. [Panduan anggaran](docs/p2-53.md).

## P2 · Update 54 · Audit Mencari nafkah

Lihat [audit dan cara mengulang pengujian](docs/p2-54.md). Agenda merangkum jumlah terjual, stok tersisa atau ditarik, dan uang masuk.

### Audit lanjutan Update 54

Terapkan migrasi D1 sampai **0012** sebelum memakai Worker baru. Untuk basis data lokal jalankan `npm run migrate`. Kelola ajakan antar akun di **Agenda → Buku Warga → Teman kampung**. Buka **Rincian hasil** di Agenda atau meja pasar untuk melihat nilai bahan dan laba sebelum tenaga dari penjualan yang sudah dibayar. [Audit dan panduan uji](docs/p2-54.md).

## P3 · Update 01 · Mengembangkan kampung

Buka **Tas → Atur letak peti** untuk menyimpan draf, melihat konflik di denah, dan memindahkan peti tanpa biaya. [Panduan penataan dan pemeriksaan akses](docs/p3-01.md).

### P2 · Jadwal gabungan

Di **Agenda → Penyiraman**, pilih petak lalu tambahkan produksi atau titip jual dalam satu konfirmasi. [Panduan jadwal gabungan](docs/p2-jadwal-gabungan.md).
