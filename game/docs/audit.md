# Baseline Pulang · 5903bd2

Branch work sama dengan main di origin. Git hanya memuat ASSETS. Tiga karakter punya 30 klip dan atlas Bali adalah diorama regional, tanpa collision skala pejalan kaki. Tidak ada kode game Kampung Kita, API, identitas, skema, save, maupun koordinasi ruang di checkout atau branch remote yang terlihat. Tidak ada migrasi yang aman untuk dijalankan terhadap warga sungguhan.

Character Studio di root tidak terlacak. README, AGENTS, package dan sumber lokal menunjukkan Vite 7, Three r180 dan modul ES. npm test lulus termasuk 30 klip dan 9 sambungan. Build Vite ke direktori sementara berhasil. Tidak ada skrip lint atau typecheck di sana. main.js (292 baris) mencampur UI dan rendering. tools/choreography.mjs (361) menggabungkan penulisan pose dan IK dalam fungsi besar. WORLD/Bali menduplikasi sumber ASSETS/World/Bali. Impor lokal Studio dari main ke hair dan motion tidak berputar. Tidak mengubah atau memasukkan file lokal tersebut ke commit. Viewer HTML hasil bundling dan lockfile dikecualikan dari batas ukuran.

## Roadmap berdasarkan GDD v1.0

Indeks di design/docs/GDD.md. Isi 27 dokumen fitur juga tercakup dalam design/WargaLand_GDD_v1.0.md. Keputusan A3+A4 sampai G4 tetap berlaku.

- P0 Pulang · In Progress. Isolasi game dalam game/ agar checkout bersih bisa berjalan dan Studio tidak tertimpa. Pertahankan Three r180 dan Vite. Uji Worker + D1 lokal. Satu alur warga baru terbuka dari klaim unik, draf 4 × 5, validasi halaman dan paket Rp0, empat tahap, kasur, keranjang, peti, tujuan hingga muat ulang. Uji balapan, duplikasi, sesi kedaluwarsa dan restart.
- P0 migrasi dan undangan · Blocked. Perlu ekspor tersamarkan, skema akun, rumah, hak undangan dan item Kampung Kita. Pemetaan ID stabil, uji pada salinan, cocokkan kepemilikan dan hitung objek sebelum serta sesudah. Jangan gunakan ID tampilan atau timpa warga lama.
- P0 identitas lintas perangkat · Implemented di [Update 24](p0-24.md). Uji dua perangkat fisik masih terbuka.
- P0 pendaftaran undangan · Implemented di [Update 25](p0-25.md). Hak undangan dari Kampung Kita masih menunggu data.
- P0 berikutnya · Planned. Uji pengguna 8/10 mencapai peti dan tujuan dalam 10 menit, 7/10 mengenali rumah dan menjelaskan tujuan. Uji ponsel nyata sebelum lulus.
- P1 jam kampung dan kebun · Implemented di [Update 26](p1-26.md). Dikerjakan sebelum uji pengguna P0 atas pilihan pemilik.
- P1 warung Bu Sari · Implemented di [Update 27](p1-27.md). Bangunannya ada sejak Update 32.
- P1 kebutuhan dan pemulihan · Implemented di [Update 28](p1-28.md).
- P1 Pak Harjo · Implemented di [Update 29](p1-29.md). Bangunan dan jalannya ada sejak Update 32.
- P1 tukang dan teras · Implemented di [Update 30](p1-30.md). Jeda dan pembongkaran belum ada.
- P1 bantuan tetangga · Implemented di [Update 31](p1-31.md). Syarat P1 lulus pada tes otomatis lokal. Uji dua ponsel dan dua pemain nyata masih terbuka.
- P1 kampung yang bisa dijelajahi · Implemented di [Update 32](p1-32.md), menjawab uji pemilik. Posisi belum diperiksa server.
- P1 Bertetangga · Implemented, menunggu uji pemain. Durable Object per kampung untuk kehadiran dan jam, kebutuhan, kebun, Bu Sari, ingatan Pak Harjo, tukang dan teras. Uji solo dan dua pemain. P0 dan P1 membatasi MVP.
- P2 hingga P4 · Designed. Ikuti rilis/design.md setelah gerbang sebelumnya. Blokir rilis saat akses privat, kepemilikan atau konsistensi transaksi gagal.
