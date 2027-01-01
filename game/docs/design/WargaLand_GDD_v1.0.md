# WargaLand • GDD v1.0

1 Januari 2027 · Simulasi kehidupan kampung Indonesia

# Identitas dan janji permainan

WargaLand adalah simulasi kehidupan multiplayer di kampung Indonesia. Pemain mengendalikan satu warga. Beranda rumahnya bisa menjadi tempat makan bersama, lapak dagang, atau bengkel kecil. Tetangga yang mampir hari ini mungkin menjadi rekan usaha minggu depan.

## Pemain yang dituju

Pemain kasual yang suka membangun, mengoleksi, berdagang, atau bermain peran bersama teman. Sesi singkat 5–15 menit harus menghasilkan satu perubahan yang bisa dilihat saat kembali. Sesi panjang cukup untuk mengalami satu hari kampung selama sekitar 30 menit nyata.

|Pilar|Keputusan yang dirasakan pemain|
|---|---|
|Rumah berguna|Menambah dapur mengubah hasil kebun menjadi barang jual. Menambah teras memungkinkan jamuan kelompok.|
|Warga saling membutuhkan|Pesanan muncul dari kebutuhan nyata. Saat pemilik lapak pergi, tetangga masih bisa membeli stok yang telah dititipkan.|
|Bebas memilih jalan|Satu avatar bisa bertani pagi ini dan menjadi tukang sore nanti. Tidak ada kelas permanen atau kemenangan wajib.|
|Santai dan berbekas|Absen tidak merusak keluarga atau menghapus rumah. Hasil proyek bersama tetap terlihat saat pemain kembali.|

## Cara membaca dokumen

Keputusan A–G, satu avatar, dunia bersama, 30 kavling per kampung, waktu bersama, kamera isometrik, pembangunan bebas dan kebutuhan sedang menjadi acuan desain. Harga, durasi tugas, ambang kondisi dan batas teknis lainnya merupakan nilai awal untuk diuji.

> Uji utama • Setelah rumah selesai, bisakah pemain menyebutkan kegiatan yang ingin dilakukan besok, dengan siapa, dan bagian rumah yang ingin diubah?

# Keputusan desain final

Keputusan berikut menggantikan pilihan yang masih terbuka pada rancangan Kampung Kita v0.1. Nama publik proyek menjadi WargaLand. Identitas akun dan catatan kepemilikan lama tetap dipertahankan.

|Kode|Aturan yang disepakati|
|---|---|
|A3 + A4|Pekerjaan bisa dimainkan langsung atau dijadwalkan. Setiap pekerjaan produktif harus punya penerima, bahan atau permintaan yang bisa dilacak.|
|B3|Harga menanggapi permintaan dan pasokan. NPC menyediakan pembeli dasar serta stok kebutuhan pokok ketika pasar sepi.|
|C1|Avatar pemain tidak menua. Pengalaman, keterampilan, rumah dan hubungan menunjukkan perjalanan hidup.|
|D4|Pemain dapat membangun keluarga dengan NPC atau pemain lain. Anak menjalankan rutinitas sebagai NPC. Setiap pemain tetap memegang kendali avatarnya sendiri.|
|E4|Pemain memilih kegiatan sebelum keluar. Laporan saat kembali merinci pekerjaan, biaya, hasil dan alasan tugas terhenti.|
|F4|Persaingan usaha, perselisihan tetangga dan politik kampung hadir dengan batas kekuasaan, jalur damai dan pilihan untuk tidak terlibat.|
|G4|Tidak ada tamat wajib. Tujuan pribadi dapat diganti setiap saat tanpa kehilangan hasil kerja sebelumnya.|

## Keputusan desain turunan

Untuk menyelaraskan C1 dan D4, anak tetap dalam fase anak. Perkembangannya berupa minat, dialog dan keterampilan. Usulan awal memakai satu anak per keluarga dan tidak mencakup suksesi generasi. Uji aturan ini bersama pemain sebelum produksi konten keluarga.

> Batas v1.0 • Dokumen menetapkan rancangan permainan. Status fitur menunjukkan urutan pengerjaan dan tidak menyatakan bahwa fitur sudah dirilis.

# Sepuluh menit pertama

Pemain baru datang membawa satu tas. Pak Harjo menunjukkan halaman dari arah jalan. “Kalau rumahnya agak mundur, depan sini masih muat buat jualan.” Pratinjau menampilkan dua posisi rumah dan sisa tanahnya.

|Menit nyata|Aksi dan hasil yang langsung terlihat|
|---|---|
|0–1|Warga lama muncul di rumah yang sudah dimiliki. Pemain baru memilih kavling jika pendaftaran terbuka. Dalam mode undangan, gunakan lahan yang diberikan admin.|
|1–3|Pilih rumah inti 4 × 5 petak, geser dan putar. Pilih posisi pintu dan warna kusen. Warga lama dapat langsung membuka keranjang panen.|
|3–5|Periksa biaya. Paket awal mencakup pintu, dua jendela, kasur dan peti. Harga akhir paket Rp0. Tambahan di luar paket harus dipisahkan.|
|5–8|Tandai fondasi, pasang panel beserta atap, lalu pilih cat. Pemain dapat meminta bantuan tutorial gratis tanpa menunggu pemain lain.|
|8–10|Tetapkan kasur sebagai titik pulang. Ambil enam singkong dari keranjang, lalu jual, simpan atau siapkan jamuan. Pilih rencana teras atau kebun.|

## Jika pemain berhenti di tengah

Simpan tahap terakhir setelah setiap keputusan. Saat kembali, lanjutkan dari langkah yang belum selesai. Tutorial bisa dilewati dengan tata letak awal otomatis. Rumah lama dan barang lama tidak diganti. Satu akun hanya menerima satu paket rumah dan satu keranjang contoh.

> Uji P0 • Sedikitnya 8 dari 10 pemain baru dapat mengakses peti dan menentukan tujuan berikutnya dalam sepuluh menit tanpa arahan penguji.

# Satu hari di kampung

Jam server berlaku untuk semua pemain. Dalam rancangan 30 menit per hari, satu jam permainan setara 75 detik nyata. Jam tidak berhenti saat editor dibuka. Tidur memulihkan energi pribadi tanpa menggeser waktu tetangga.

|Jam kampung|Waktu nyata|Contoh kesempatan|
|---|---|---|
|05.00–10.00|6 menit 15 detik|Panen, memberi makan ayam, sarapan, belanja bahan.|
|10.00–16.00|7 menit 30 detik|Mengantar barang, membangun rumah, menjelajah sungai.|
|16.00–21.00|6 menit 15 detik|Membuka lapak, kerja bakti, mengundang teman.|
|21.00–05.00|10 menit|Ronda, warung malam, memancing, menata interior.|

## Satu hari milik Dini

Pukul 05.00 Dini memanen enam singkong. Ia menjual empat dan menyimpan dua untuk Pak Harjo. Pukul 10.00 ia menerima pekerjaan mengantar genteng. Menjelang sore ia memasang lantai teras sendiri, lalu meminta tetangga membantu menyelesaikan atap.

Pukul 18.00 Pak Harjo membawa alat masak. Dini menggelar tikar. Seorang teman yang baru masuk malam hari bisa ikut makan atau mengambil pekerjaan ronda. Sebelum keluar, Dini menitipkan bahan untuk diolah. Ia dapat melihat kapan pekerjaan itu selesai dalam waktu nyata.

## Masuk pada waktu yang kurang nyaman

Selalu tersedia satu pekerjaan, sumber makanan, tempat istirahat dan titik sosial. Pesanan pasar yang sudah diterima tetap bisa diserahkan lewat kotak titipan. Acara penting berlangsung beberapa kali pada jam nyata yang berbeda.

> Satuan • Jadwal sosial memakai jam kampung. Batas kontrak, pemungutan suara dan jadwal offline selalu menampilkan sisa waktu nyata.

# Kebutuhan dan pemulihan

Kebutuhan tingkat sedang mengubah pilihan kegiatan. Empat indikator bernilai 0–100 dan dimulai pada 80. Di bawah 40, tampilkan saran pemulihan. Di bawah 25, tampilkan efek yang berlaku sebelum pemain menyetujui tugas.

|Kondisi|Pemicu dan akibat|Cara memulihkan|
|---|---|---|
|Kenyang|Turun 2 per menit aktif. Saat rendah, kerja fisik memakai 2 energi ekstra.|Makan satu porsi menambah 45.|
|Energi|Turun 8 setiap tugas berat. Saat rendah, durasi kerja fisik bertambah 15%.|Istirahat 20 detik di kasur menambah 50.|
|Kebersihan|Turun 12 setiap tugas berlumpur. Saat rendah, bonus keakraban NPC berkurang 20%.|Mandi menambah 65.|
|Suasana hati|Turun 6 sejak pengulangan ketiga pekerjaan identik. Saat rendah, bonus keahlian turun 15%.|Hobi atau obrolan bermakna menambah 25.|

## Aturan perhitungan

Hitung kondisi sebelum tugas dimulai. Kunci durasi saat diterima. Bulatkan detik ke atas dan simpan pecahan nilai hubungan hingga ditampilkan. Tugas berat 40 detik pada energi rendah berlangsung 46 detik. Upah pokok tetap utuh. Berganti jenis aktivitas memutus hitungan pengulangan.

## Perlindungan ritme santai

Saat diam, menyusun denah atau keluar, kebutuhan pribadi berhenti turun. Tidak ada kematian atau kehilangan barang akibat kondisi rendah. Warung balai menyediakan porsi sederhana, bangku, tempat cuci dan obrolan gratis yang memulihkan kondisi sampai 40. Bantuan langsung dipakai dan tidak bisa dijual.

> Uji • Masuk pukul 23.00 tanpa uang dan dengan keempat indikator rendah. Pemain harus bisa pulih, bekerja, dan pulang tanpa pinjaman.

# Kavling, kampung dan kecamatan

Satu kampung menyediakan 30 kavling rumah. Kapasitas ini mengatur kepemilikan tanah. Batas pengunjung bersamaan ditetapkan terpisah setelah pengujian performa. Pemain tetap mempunyai satu alamat utama saat bepergian.

|Area|Fungsi dan alasan berkunjung|
|---|---|
|Tiga lingkungan|Masing-masing sepuluh rumah menghadap jalan lokal. Pos ronda dan papan kegiatan menjadi tempat bertemu terdekat.|
|Pusat kampung|Balai, warung dan bengkel mengelilingi lapangan. Tersedia jasa dasar, pengumuman, pemulihan dan rapat warga.|
|Tepi kampung|Kebun umum dan sungai menyediakan bahan bagi warga yang memakai seluruh halamannya untuk bangunan.|
|Terminal|Pilih kampung tujuan, lihat kapasitas, komoditas khas dan teman yang mengizinkan kehadirannya terlihat.|
|Kecamatan|Pasar antarkampung dan proyek penghubung. Pemain dapat kembali ke rumah kapan saja dari titik perjalanan.|

## Variasi wilayah

Dataran rendah menghasilkan singkong dan sayuran. Pegunungan menawarkan kopi dan jalur kebun. Pesisir menyediakan ikan serta kegiatan perahu. Kebutuhan dasar tersedia di ketiganya. Barang khas tetap dapat dibeli melalui pasar agar perjalanan menjadi pilihan.

## Ketika kampung penuh

Pendaftaran baru menawarkan kampung terhubung. Pemindahan rumah hanya terjadi atas permintaan pemilik. Cadangkan tujuan, periksa bentuk lahan, tampilkan pratinjau lalu tukar alamat dalam satu transaksi. Jika gagal, alamat dan inventaris lama tetap berlaku.

> Akses • Pengunjung boleh berbelanja, bekerja dan menghadiri acara sesuai izin. Hanya warga berdomisili yang dapat memilih proyek setempat.

# Denah yang bisa tumbuh

Kavling uji 12 × 16 petak dengan skala satu meter per petak. Sisakan satu petak di kiri, kanan dan belakang, serta dua di depan. Bidang bangunan maksimum 10 × 13 petak per lantai. Rumah bertambah luas di dalam batas milik sendiri.

|Cara desain|Kontrol dan hasil|
|---|---|
|Siap pakai|Pilih denah, arah pintu dan gaya. Tampilkan sisa halaman sebelum penempatan.|
|Modular|Tempel kamar, teras atau dapur pada sisi yang valid. Satu dinding bersama cukup dibayar sekali.|
|Bebas|Tarik dinding siku-siku, pindahkan bukaan, pecah ruang dan pilih arah bubungan. Atap mengikuti ruang yang tertutup.|

## Pemeriksaan sebelum membangun

Sediakan jalur selebar satu petak dari jalan ke pintu, kasur, titik pulang dan semua ruang. Periksa putaran pintu, sisi interaksi perabot, ruang tangga, tumpuan lantai atas serta batas atap dan balkon. Tandai setiap konflik dengan pola dan tombol Tunjukkan.

## Contoh keputusan ruang

Rumah inti memakai 20 petak. Dua pilihan perluasan masing-masing memakai enam petak. Teras mengundang kegiatan sosial. Kebun menambah hasil pangan. Pemain yang membangun keduanya masih bisa mempertahankan jalan samping untuk mengantar barang tanpa melewati kamar.

## Satu format denah

Simpan lantai, segmen dinding, sisi sambungan, bukaan, gaya dan benda secara terpisah. Pemilik dapat mengubah desain siap pakai di editor bebas. Saat gaya atap belum cocok, tawarkan bentuk sederhana di pratinjau.

> Uji • Pindahkan lemari menutupi pintu tunggal. Editor harus menunjukkan lemari yang bermasalah dan mencegah pembayaran.

# Proses membangun dan merenovasi

Pemilik menyimpan draf privat, meminta rincian biaya, lalu menyetujui proyek. Server memeriksa ulang versi rumah, izin, stok dan saldo. Setelah konfirmasi, desain terkunci. Pemilik dapat menjeda pekerjaan atau mengganti pelaksana tugas yang belum dimulai.

|Tahap|Tindakan|Perubahan di dunia|
|---|---|---|
|Fondasi|Cocokkan patok dengan sudut denah.|Garis kapur menjadi lantai dasar.|
|Struktur|Arahkan panel ke sisi yang disorot.|Tiang dan dinding muncul.|
|Atap|Pilih arah bubungan yang valid.|Genteng terpasang dan bayangan berubah.|
|Finishing|Sapukan warna atau terapkan sekaligus.|Kusen, cat dan papan nama terlihat.|

## Bekerja sendiri atau bersama

Pemilik bekerja gratis. Tukang NPC mengenakan Rp5.000 per tugas dan dapat bekerja saat pemilik pergi. Maksimal tiga tetangga berbagi tugas tanpa hak edit. Satu tugas dikunci 60 detik nyata dan diperpanjang selama aktif. Setelah putus koneksi, tugas yang kedaluwarsa dapat diambil alih.

## Renovasi yang aman

Rumah lama tetap berfungsi sampai seluruh pekerjaan selesai. Tampilkan perancah pada bagian yang berubah. Minta izin memindahkan perabot terdampak ke penyimpanan sementara gratis. Saat beralih denah, tempatkan karakter yang terhalang di pintu depan.

Pembongkaran menghasilkan separuh bahan berbayar per jenis, dibulatkan ke bawah. Benda paket awal hanya dapat digunakan kembali. Kesalahan pemasangan tidak menghabiskan bahan.

> Gotong royong • Pembantu mendapat 10 poin kerukunan untuk tugas sah pertama per proyek, maksimal tiga proyek berbeda per hari nyata. Setelah itu ia tetap bisa membantu.

# Biaya teras dan perkembangan rumah

Harga proyek dihitung dari kekurangan bahan setelah stok yang disetujui dipakai, ditambah ongkos tukang. Contoh berikut memakai harga penawaran saat itu untuk teras terbuka 2 × 3 petak.

|Bahan|Butuh|Stok|Harga unit|Subtotal|
|---|---|---|---|---|
|Ubin|6|2|Rp5.000|Rp20.000|
|Tiang|2|0|Rp10.000|Rp20.000|
|Panel atap|6|2|Rp2.500|Rp10.000|
|Total bahan| | | |Rp50.000|

Dengan saldo Rp60.000, bekerja sendiri menyisakan Rp10.000. Dua tugas NPC menghabiskan seluruh saldo. Tiga tugas NPC membutuhkan tambahan Rp5.000. Tawarkan pengerjaan satu tugas oleh pemilik atau tetangga.

## Lima tingkat kemampuan

|Level|Syarat|Yang terbuka|
|---|---|---|
|1|Selesaikan pengenalan.|Rumah inti, peti, kasur, teras dan kebun dasar.|
|2|Bangun teras atau kebun.|Kamar baru, dapur dan atap limasan.|
|3|Gunakan satu ruang tambahan.|Tangga, lantai atas dan balkon.|
|4|Penuhi lima pesanan kebun atau dapur.|Lapak permanen, bengkel dan paviliun.|
|5|Penuhi sepuluh pesanan lanjutan atau bantu lima proyek berbeda.|Pendopo, syukuran besar dan ornamen daerah.|

> Gaya • Rumah Kayu, Tropis, Minimalis, Limasan dan Joglo dapat dipertahankan saat naik tingkat. Level memberi pilihan baru tanpa memaksa bentuk rumah berubah.

# Pekerjaan yang dibutuhkan warga

Setiap kontrak mencantumkan pemesan, lokasi, bahan, hasil, upah yang dicadangkan dan tenggat nyata. Pemain bebas berganti profesi. Mode aktif memberi kendali mutu. Mode terjadwal menghemat perhatian dan memakai permintaan yang sama.

|Profesi|Interaksi aktif|Hasil dan penerima|
|---|---|---|
|Petani|Pilih bibit, atur petak, panen saat siap.|Bahan untuk dapur warga atau stok warung.|
|Tukang|Cocokkan panel dan arah atap.|Bagian rumah yang dibayar pemilik atau proyek balai.|
|Kurir|Pilih urutan alamat dan serahkan paket.|Stok sampai di lapak pemesan.|
|Juru masak|Atur urutan bahan dan waktu angkat.|Pesanan katering atau jamuan keluarga.|
|Nelayan|Pilih lokasi lalu jaga tarikan tali.|Ikan untuk pasar dan warung malam.|
|Peternak|Atur pakan dan kumpulkan telur.|Bahan sarapan dan pesanan toko roti.|

## Bagaimana pekerjaan muncul

Warung menargetkan 30 singkong. Tersisa 12, dengan delapan sudah dipesan dari petani. Kekurangan bersih sepuluh unit menghasilkan dua kontrak lima unit bila anggaran cukup. Setelah diterima, kuantitas langsung dicadangkan. Kontrak yang kedaluwarsa diperiksa ulang sebelum ditawarkan.

## Aktif dan terjadwal

Tugas aktif yang memenuhi standar membayar upah penuh serta bonus mutu hingga 20% dari dana bonus pemesan. Mode terjadwal membayar upah dasar dan membutuhkan waktu lebih lama. Tugas sosial, voting, hadiah, hubungan dan kunjungan privat harus dilakukan sendiri.

> Uji • Saat dua kurir menerima pesanan terakhir bersamaan, hanya satu mendapat reservasi. Kurir lain langsung melihat pekerjaan pengganti.

# Kebun, ternak dan eksplorasi

Pemain belajar tentang biaya kesempatan lewat keranjang pertama. Enam singkong bisa menghasilkan uang, bahan masak atau pertemuan dengan tetangga. Gunakan penawaran awal Rp4.000 per unit sebelum pemain masuk pasar dinamis.

|Tindakan|Uang masuk|Konsekuensi berikutnya|
|---|---|---|
|Jual enam|Rp24.000|Bu Sari menawarkan pesanan pasokan pertama.|
|Jual empat|Rp16.000|Dua sisanya cukup untuk jamuan bersama Pak Harjo.|
|Simpan enam|Rp0|Tersedia bahan untuk tiga kali memasak dua singkong.|

## Siklus produksi

Kebun percobaan 2 × 3 memuat enam tanaman. Satu bibit menghasilkan satu singkong setelah 20 menit nyata dan satu kali penyiraman. Saat panen, berikan bibit pengganti terikat lahan. Bibit tidak dapat dijual. Tanaman matang tetap utuh saat pemain absen.

Satu kandang dasar menampung dua ayam. Setiap ayam memakai satu porsi pakan untuk menghasilkan satu telur per 30 menit nyata. Sarang menyimpan empat telur. Jika sarang penuh atau pakan habis, produksi berhenti tanpa penyakit atau kematian. Persediaan selalu terlihat sebelum keluar.

## Dari sungai ke meja makan

Di sungai, pemain memilih titik, membaca riak lalu mengatur tarikan. Mode bantu mengganti penahanan dengan ketukan. Ikan pertama membuka catatan habitat. Hasil berikutnya bisa dimasak, dijual atau diberikan sebagai hadiah sesuai minat NPC.

> Pemulihan • Jika seluruh halaman terpakai, tawarkan petak komunal dan titik pancing gratis. Saat inventaris penuh, biarkan hasil tetap di sumbernya.

# Harga pasar dan penyangga NPC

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

# Usaha rumahan dan arus uang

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

# Jadwal sebelum keluar

Pemain membuka Agenda, memilih tugas, memeriksa kebutuhan bahan, durasi nyata, biaya maksimal, serta tujuan penyimpanan. Tombol Keluar Tanpa Jadwal selalu terlihat. Avatar yang sedang offline tidak dapat diajak mengambil keputusan sosial.

|Urutan contoh|Waktu nyata|Syarat dan hasil|
|---|---|---|
|1. Siram|5 menit|Satu petak kebun milik sendiri menerima air. Tidak memanen tanaman yang belum matang.|
|2. Olah keripik|10 menit|Gunakan dua singkong dan satu minyak yang telah disisihkan. Hasil dua bungkus masuk peti.|
|3. Titip jual|5 menit|Pindahkan kedua bungkus dari tugas kedua ke lapak pada harga yang disetujui. Pendapatan menunggu pembeli.|

## Batas otomatisasi

Usulan awal maksimal tiga tugas berurutan dan dua jam nyata per agenda. Tidak ada pengulangan otomatis. Gunakan hanya stok yang disisihkan, keluaran tugas sebelumnya atau kontrak dengan waktu cukup. Dilarang membeli pengganti, membuat utang, mengubah izin, berinteraksi romantis atau memilih dalam rapat.

## Jika kondisi berubah

Tahap yang selesai tetap sah. Bila lapak penuh, simpan keripik di peti. Bila peti juga penuh, simpan hasil dalam paket klaim tanpa kedaluwarsa. Jika tugas gagal, lewati tugas yang bergantung padanya dan lepaskan cadangan. Kebutuhan pribadi tetap beku. Jadwal tidak menggandakan produksi alami atau kontrak NPC.

> Laporan masuk • “Dua pekerjaan selesai. Keripik belum dijual karena lapak penuh. Dua bungkus tersimpan di peti.” Pilihan berikutnya adalah Buka Lapak atau Ambil Barang.

# Keterampilan dan tujuan pribadi

Pemain dapat mengejar tabungan, keahlian, hubungan, koleksi atau kontribusi publik. Buku Warga menampilkan satu tujuan pilihan dan beberapa saran yang bisa diabaikan. Tidak ada kehilangan kemajuan saat berganti fokus.

|Keahlian|Tindakan yang melatih|Contoh manfaat|
|---|---|---|
|Bertani|Merawat dan memanen petak.|Informasi kematangan dan pola tanam tersimpan.|
|Pertukangan|Menyelesaikan bagian proyek.|Simpan modul dan pilihan ukiran.|
|Memasak|Mengolah resep dengan mutu baik.|Variasi lauk dan penyajian jamuan.|
|Berdagang|Memenuhi pesanan dari pembeli berbeda.|Riwayat margin dan label rak tambahan.|
|Menjelajah|Menemukan habitat dan rute baru.|Penanda peta dan album temuan.|

## Kemajuan tanpa penuaan

Uji lima tingkat per keahlian, mulai dari tingkat satu. Ambang pengalaman kumulatif 0, 50, 150, 350 dan 700. Tugas aktif sah memberi 10 poin untuk keahlian utama, tugas jadwal memberi 3. Tindakan identik dalam satu transaksi dihitung sekali. Tindakan yang dibatalkan tidak memberi poin.

## Contoh tujuan yang saling terhubung

Dini memilih “Buka sarapan di teras”. Ia menandai dapur, dua resep, dan pelanggan pertama. Di tengah jalan ia ikut memperbaiki jembatan. Saat kembali, catatan dagangnya masih ada. Setelah tujuan selesai, papan warung menjadi kenangan dan pemain boleh memilih kegiatan yang sama sekali berbeda.

> Akses setara • Keterampilan membuka variasi, informasi dan kemudahan. Seluruh kebutuhan pokok, pertemanan dan hak suara tetap tersedia tanpa syarat tingkat profesi.

# Warga dengan rutinitas dan ingatan

Setiap NPC memiliki tempat tinggal, jam kegiatan, tujuan pribadi, kesukaan, dan reaksi terhadap tindakan pemain. Aktivitas publik memakai jadwal bersama. Riwayat pribadi hanya mengubah percakapan dan tawaran untuk pemain yang bersangkutan.

|Warga|Kegiatan|Tujuan dan kaitan dengan pemain|
|---|---|---|
|Pak Harjo|Bengkel pagi, proyek siang, teras sore.|Ingin menghidupkan kerja bakti. Mengajarkan renovasi dan membawa alat masak untuk jamuan pertama.|
|Bu Sari|Belanja pagi, warung saat makan, hitung stok sore.|Mencari pemasok tetap. Menawarkan kontrak ketika persediaan menipis.|
|Raka|Antar paket siang, memancing sore.|Mencari rute lebih cepat. Menunjukkan jalan pintas setelah ikut proyek jembatan.|
|Mbak Nisa|Kebun pagi, koperasi sore.|Membuka kebun komunal dan membantu warga yang kekurangan lahan.|

## Pertemuan kedua dengan Pak Harjo

Jika pemain mengadakan jamuan, Pak Harjo bertanya, “Tikar kemarin masih ada? Bu Sari kepingin ikut makan.” Jika semua dijual, ia menawarkan pratinjau lapak. Jika semua disimpan, ia menawarkan pot. Untuk kombinasi, utamakan jamuan, penjualan, lalu penyimpanan.

## Aturan ingatan

Catat peristiwa yang selesai, tokoh terkait dan tindak lanjut. Utamakan janji aktif, lalu kenangan terbaru yang belum dibahas, baru dialog umum. Jangan ulangi ucapan pembuka yang sama dua kali berturut-turut jika ada pilihan lain. Interaksi pribadi tidak memindahkan NPC publik ke dua lokasi sekaligus.

> Uji • Dua pemain menyapa Pak Harjo bersamaan setelah mengambil keputusan berbeda. Keduanya melihat lokasi yang sama dan mendapat tindak lanjut yang sesuai.

# Pertemanan dan pasangan

Jalur NPC memakai perkembangan cerita. Jalur sesama pemain memakai persetujuan langsung. Kegiatan bersama tetap bisa dilakukan sebagai teman tanpa kewajiban menjalin hubungan romantis.

|Tahap NPC|Pemicu awal|Yang berubah|
|---|---|---|
|Kenalan|Berkenalan dan bertanya tentang kegiatan.|Nama dan jadwal umum muncul di Buku Warga.|
|Teman|20 kedekatan dan satu kegiatan bersama.|Undangan makan, permintaan pribadi dan cerita ringan.|
|Sahabat|50 kedekatan dan satu cerita selesai.|Kegiatan khusus, kunjungan dengan izin, foto bersama.|
|Pasangan|75 kedekatan, cocok, tersedia dan saling setuju.|Kencan, percakapan masa depan dan pilihan komitmen.|
|Menikah|Kedua pihak menerima lamaran.|Tentukan alamat keluarga dan acara perayaan.|

## Kedekatan dan batas

Percakapan baru memberi 2 poin, bantuan bermakna 5, dan hadiah yang disukai 3. Batas 10 poin per NPC per hari nyata. Poin membuka kesempatan mengajak. Keputusan NPC juga mempertimbangkan cerita dan ketersediaan. Hubungan tidak turun karena pemain absen.

## Hubungan antarpemain

Ajakan teman, pasangan dan pernikahan memerlukan penerimaan terpisah. Tolak secara privat, matikan undangan, blokir atau laporkan. Tidak ada skor yang dapat memaksa status. Fitur romantis hanya untuk pengguna dewasa yang memenuhi syarat dan karakter dewasa. Tahan fitur jika kelayakan belum bisa dipastikan.

> Batas sosial • Satu pasangan aktif per avatar. Jalur saudara pilihan dan pasangan saling eksklusif. Berpisah dapat dilakukan sepihak tanpa persetujuan lawan main.

# Rumah tangga dan anak NPC

Pemain mengendalikan satu avatar. Pasangan NPC menjalani kegiatannya sendiri. Pasangan sesama pemain tetap memakai akun, inventaris, agenda dan avatar masing-masing. Kedua bentuk keluarga dapat memiliki anak NPC melalui keputusan bersama.

## Membentuk keluarga

Setelah menikah, pilih rumah tempat berkumpul. Kepemilikan kedua kavling tidak berubah. Tambahkan sudut anak berisi tempat beristirahat dan benda hobi. Konfirmasikan pilihan menghadirkan anak secara terpisah. Usulan awal satu anak per keluarga, dengan opsi tetap hidup tanpa anak.

|Waktu|Rutinitas mandiri|Interaksi sukarela|
|---|---|---|
|Pagi|Sarapan dan merawat tanaman.|Pilih bibit bersama atau menyiapkan bekal.|
|Siang|Belajar di balai dan bermain.|Lihat karya baru setelah ia pulang.|
|Sore|Menjalankan hobi sesuai minat.|Berkebun, menggambar atau memasak bersama.|
|Malam|Menyimpan karya dan istirahat.|Buka album atau bacakan cerita.|

## Perkembangan tanpa penuaan

Anak tetap pada fase anak. Tiga kegiatan sejenis membuka cerita minat, misalnya membuat herbarium. Karya dapat dipajang di rumah. Anak tidak menghasilkan upah, berdagang, atau menerima pesan privat pemain asing. Rutinitas aman berjalan tanpa pengawasan dan tanpa penalti saat orang tua absen.

## Perubahan rumah tangga

Saat berpisah, cabut akses privat pasangan, kembalikan benda pinjaman dan pertahankan hak milik. Anak tetap terhubung ke satu catatan keluarga. Kunjungan pribadi dapat dilakukan lewat adegan balai terpisah tanpa membuka lokasi pihak lain. Blokir mengalahkan semua undangan keluarga.

> Uji • Kedua pasangan keluar, satu kembali dan memutus hubungan. Pastikan tidak ada duplikasi anak, kehilangan rumah atau pembukaan kembali akses akun yang diblokir.

# Persaingan dan penyelesaian konflik

Konflik menghasilkan keputusan yang bisa dimainkan. Seorang warga boleh menolak ikut dan tetap menikmati kegiatan dasar. Bedakan peristiwa simulasi dari laporan perilaku pemain yang memerlukan moderasi.

|Pemicu|Pilihan pemain|Batas konsekuensi|
|---|---|---|
|Dua lapak berebut pembeli|Ubah resep, buat paket hemat, atau patungan promosi.|Persaingan memengaruhi permintaan. Pesaing tidak bisa menutup lapak lain.|
|Jamuan malam dianggap ramai|Pilih versi tenang, pindah ke balai atau jadwalkan ulang.|Efek suara bisa dibisukan per pengguna. Tidak ada denda otomatis dari keluhan.|
|Bahan proyek kurang|Cari pemasok baru, kurangi lingkup atau tunda.|Cadangan dikembalikan jika proyek dibatalkan.|
|Dua calon menawarkan program berbeda|Hadiri debat bertema, baca ringkasan atau abstain.|Pemenang tidak dapat menyingkirkan lawan atau mengambil tanah.|

## Contoh cerita tiga pertemuan

Bu Sari khawatir lapak baru mengurangi pembeli sarapan. Pemain boleh menawarkan menu berbeda atau memasok keripik kepadanya. Pada pertemuan berikutnya harga dan jumlah pesanan mengikuti pilihan tersebut. Jika pemain mengabaikan cerita, kontrak dasar tetap tersedia.

## Reputasi yang bisa dipulihkan

Pisahkan mutu layanan, kerukunan dan hubungan pribadi. Gunakan peristiwa terverifikasi seperti pesanan selesai atau bantuan nyata. Tidak ada penilaian negatif massal yang otomatis menghapus akses. Perbaikan layanan membuka kembali kontrak opsional setelah pesanan pengganti selesai.

> Perlindungan • Pelecehan, spam dan intimidasi masuk alur blokir serta laporan. Mediasi cerita tidak diwajibkan bagi korban. Peran politik tidak memberi alat moderasi.

# Musyawarah dan proyek publik

Papan RT menampilkan anggaran, status bahan, manfaat proyek, waktu tersisa dan catatan keputusan. Pemain dapat berkontribusi tanpa mencalonkan diri. Pengelolaan bersifat hybrid. Sistem menjamin layanan pokok, warga menentukan pengembangan.

## Siklus usulan awal dalam waktu nyata

|Tahap|Aturan|
|---|---|
|Usul • 24 jam|Warga memilih rancangan dari katalog, misalnya jembatan atau kios pasar. Sistem menghitung bahan, biaya dan dampak ruang.|
|Pilih • 48 jam|Satu suara per warga terdaftar saat pemungutan dibuka. Domisili ganda dilarang. Jumlah suara disajikan secara agregat.|
|Bangun • 72 jam|Pekerjaan sukarela dan kontrak berbayar dicatat terpisah. Warga melihat kontribusi dan kekurangan bahan secara langsung.|
|Buka dan tinjau|Jembatan memberi jalan pintas ke sungai. Kios memberi tempat jual tambahan. Usulan yang tertunda dapat kembali diajukan.|

## Jika peserta sedikit

Kuorum awal 20% warga yang berhak, dibulatkan ke atas. Jika suara seri, dahulukan usulan yang paling lama menunggu. Jika kuorum gagal, lanjutkan pemeliharaan rutin dan buka pemungutan baru. NPC membantu tugas tersisa sesuai dana setelah proyek sah disetujui.

## Jabatan dan dana

Koordinator dipilih untuk 14 hari nyata, maksimal dua masa berturut-turut. Ia mengatur agenda acara dan mengajukan prioritas dari katalog. Pembayaran hanya kepada kontrak publik yang sudah diverifikasi. Anggaran berasal dari alokasi sistem dan bagian biaya pasar yang tercatat. Saldo tidak dapat dipindahkan ke akun pribadi secara bebas.

> Uji • Pada 30 warga, kuorum enam suara. Pindah kampung setelah memilih tidak menghasilkan hak suara kedua pada siklus yang sama.

# Acara yang membuat warga kembali

Ritme harian singkat perlu disandingkan dengan acara yang berlangsung cukup lama untuk pemain dengan jadwal berbeda. Kalender menampilkan jam perangkat, sisa waktu nyata dan kesempatan berikutnya.

|Ritme|Kegiatan|Hasil yang bertahan|
|---|---|---|
|Setiap sesi|Buka agenda, pilih satu pekerjaan, temui warga.|Perubahan stok, tabungan atau percakapan.|
|Harian nyata|Pesanan warung, kegiatan hobi, undangan makan.|Foto, resep atau kemajuan cerita.|
|Mingguan nyata|Pasar malam, lomba halaman dan kerja bakti.|Papan kenangan kampung dan variasi dekorasi.|
|Musiman|Festival panen atau pekan kuliner antarkampung.|Ornamen dan cerita wilayah yang bisa hadir kembali.|

## Contoh acara • Syukuran rumah

Sesudah proyek selesai, pemilik menentukan cakupan tamu, memasang tikar dan memilih menu dari stok. NPC dapat hadir jika pemain lain tidak tersedia. Tamu membawa minuman atau membantu menyajikan makanan. Tampilkan kontribusi dengan persetujuan. Acara berakhir dengan foto opsional, pembersihan otomatis dan pemulihan izin awal.

## Ketika pemain kembali setelah lama pergi

Urutkan ringkasan dari barang siap diambil, perubahan kampung, lalu undangan yang masih berlaku. Acara yang sudah lewat masuk album publik jika peserta menyetujui. Hindari daftar tugas kedaluwarsa dan reset beruntun. Tawarkan satu aksi singkat untuk memulai kembali.

> Ukuran keberhasilan • Tanyakan apa yang menarik pemain kembali. Pisahkan keinginan menemui seseorang, menyelesaikan bangunan, mengambil hasil usaha dan ikut acara.

# Kontrol ponsel dan desktop

Layar utama mengutamakan karakter dan lingkungan. Bagian atas menampilkan waktu, saldo dan kondisi yang memerlukan perhatian. Bagian bawah menyediakan Tas, Rumah, Agenda dan Peta. Ketuk warga atau objek untuk membuka tindakan yang tersedia di lokasi tersebut.

|Konteks|Ponsel|Desktop|
|---|---|---|
|Berjalan|Ketuk tujuan. Tahan untuk melihat jalur.|Klik tujuan atau gunakan WASD.|
|Kamera|Geser dua jari, cubit untuk zoom, tombol putar 90°.|Seret tombol kanan, roda tetikus, Q dan E.|
|Interaksi|Ketuk objek lalu pilih tindakan di panel bawah.|Klik objek atau tekan tombol interaksi terdekat.|
|Membangun|Tarik pegangan dinding. Tombol putar objek terpisah.|Seret sisi, R untuk putar, Ctrl+Z untuk urungkan.|

## Tiga layar yang menentukan

Panel pekerjaan menampilkan hasil bersih, penerima, kondisi yang terdampak dan tenggat. Editor menampilkan biaya perubahan, saldo akhir, urungkan dan pratinjau dari jalan. Agenda membedakan waktu kampung dan menit nyata serta memberi peringatan jika output tidak muat.

## Aksesibilitas

Target sentuh awal 44 × 44 piksel CSS. Gunakan ikon bersama teks, indikator pola untuk denah tidak valid, ukuran teks yang dapat diperbesar dan opsi kurangi gerakan. Setiap aksi berwaktu memiliki alternatif tanpa ketepatan gerak. Jangan menumpuk notifikasi di atas tombol konfirmasi.

> Contoh pesan • “Uangmu kurang Rp5.000. Kerjakan satu tugas sendiri agar proyek bisa dimulai.” Sediakan pilihan Ubah Pembagian atau Simpan Draf.

# Bahasa visual, animasi dan suara

Gunakan 3D bergaya realistis dengan kamera isometrik. Komposisi harus mudah dibaca dari layar ponsel. Identitas kampung muncul dari bentuk atap, teras yang dipakai, tanaman di pot bekas, selokan dan barang dagangan yang berubah sesuai stok.

|Lapisan|Arahan produksi|
|---|---|
|Lingkungan|Genteng terakota, kayu, plester terang dan hijau dedaunan. Bedakan gang, halaman privat dan ruang umum lewat permukaan dan batas rendah.|
|Karakter|Siluet dan warna pakaian mudah dibedakan. Satu kerangka humanoid dengan penyesuaian proporsi, variasi postur dan aksesori.|
|Pencahayaan|Bayangan lembut pagi, kontras terkendali siang, cahaya hangat sore dan lampu teras malam. Pertahankan keterbacaan jalan.|
|Interaksi|Pudar atap dan dinding penghalang kamera. Penanda target muncul dekat tangan atau benda yang akan digunakan.|

## Animasi yang diperlukan

Diam, berjalan, berlari, berputar, duduk, tidur, menyapa, mengambil, membawa, menyiram, memasang panel dan memasak. Selaraskan langkah dengan kecepatan agar kaki tidak meluncur. Sesuaikan tangan dengan tinggi alat. Transisi keluar selalu mengembalikan kontrol dan melepas properti.

## Suara dengan fungsi

Gunakan suasana lokal dengan lapisan burung, angin, langkah, kegiatan bengkel dan warung. Konfirmasi transaksi terdengar sesudah server menerima tindakan. Pisahkan volume lingkungan, efek dan musik orisinal. Sediakan tanda visual untuk setiap isyarat yang memengaruhi permainan.

> Uji jalan • Sembunyikan semua label dan lihat dari kamera bermain. Pemain seharusnya dapat membedakan rumah sendiri, kios yang buka dan tetangga yang sedang mengadakan acara.

# Dunia bersama dan penyimpanan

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

# Performa, privasi dan pendapatan

Prioritaskan sesi pertama pada ponsel Android dan jaringan yang berubah-ubah. Target di bawah adalah anggaran uji. Hasil pengukuran pada perangkat nyata menentukan penyesuaian.

|Target awal|Cara menguji dan respons jika gagal|
|---|---|
|30 FPS|Uji kampung 30 rumah dengan kamera bergerak selama lima menit. Catat waktu gambar median dan persentil 95. Turunkan bayangan dan jarak detail lebih dulu.|
|Masuk ≤10 detik|Uji cache kosong pada 10 Mbps. Muat jalan masuk, avatar dan rumah dekat terlebih dahulu. Tunda interior jauh dan pakaian opsional.|
|Kontrol tetap tanggap|Uji latensi 150 ms, putus 15 detik dan sambung ulang. Animasi pilihan boleh langsung tampil. Uang berubah setelah konfirmasi.|

## Mengendalikan biaya

Gabungkan gambar objek sejenis, gunakan beberapa tingkat detail, hentikan animasi jauh dan lepas tekstur area yang ditinggalkan. Kirim posisi hanya kepada pengamat terdekat. Hitung hasil offline dari cap waktu. Hindari proses terpisah yang berjalan terus untuk setiap tanaman.

## Privasi dan moderasi

Tampilkan nama pilihan, bukan identitas login. Lokasi teman, album, undangan dan izin rumah memerlukan kontrol terpisah. Batasi percakapan privat untuk akun yang belum memenuhi syarat. Kelola laporan melalui moderator dengan riwayat penanganan dan jalur banding.

## Model pendapatan yang diusulkan

Mulai dari papan sponsor di lokasi publik dan acara bertema dengan label jelas. Uji variasi kosmetik setelah ekonomi stabil. Tidak menjual hak suara, percepatan kedekatan, privasi, bantuan pokok atau keuntungan harga pasar. Ukur dampak setiap penempatan pada penyelesaian sesi.

> Prioritas • Saat perangkat kewalahan, pertahankan interaksi, akses rumah dan kejelasan transaksi. Kurangi efek lingkungan dahulu.

# Urutan pengembangan solo

Bangun satu rangkaian kegiatan yang dapat dimainkan sampai selesai sebelum memperbanyak profesi, aset dan wilayah. Setiap tahap berakhir pada demonstrasi yang bisa diulang. P0 dan P1 menjadi batas MVP yang disarankan.

|Tahap|Lingkup|Syarat kelulusan|
|---|---|---|
|P0 • Pulang|Migrasi warga lama, satu kavling, rumah inti, editor posisi, peti dan kasur.|Masuk ulang mengembalikan alamat dan isi peti dengan benar. Pemain baru dapat menyelesaikan pengenalan.|
|P1 • Bertetangga|Jam bersama, kondisi, satu kebun, warung NPC, Pak Harjo, satu tugas tukang, teras dan bantuan.|Dua akun menyelesaikan teras bersama. Pemain solo bisa mencapai hasil serupa. Pertemuan kedua mengingat panen.|
|P2 • Mencari nafkah|Harga dinamis, kontrak, agenda offline, meja jual, keahlian, acara dan teman.|Stok terakhir terjual sekali. Hasil offline bisa dipulihkan tanpa duplikasi. Pemain memahami laporan laba.|
|P3 • Mengembangkan kampung|Editor bebas, tingkat rumah lanjutan, usaha, ternak, eksplorasi, konflik dan proyek publik.|Renovasi tidak menutup akses. Proyek selesai di kampung ramai maupun sepi.|
|P4 • Menetap|Pasangan, keluarga, anak NPC, pemerintahan, tingkat rumah akhir dan kampung terhubung.|Uji izin keluarga, perpindahan domisili dan pemilihan lintas wilayah lulus.|

## Yang ditunda sampai terbukti perlu

Perluasan lintas kecamatan skala besar, kendaraan kompleks dan konten musiman berbiaya tinggi menunggu data retensi. Penuaan pemain dan pergantian generasi tidak masuk visi C1.

> Demo pertama • Klaim atau buka rumah lama, jual sebagian singkong, bantu pasang teras, undang Pak Harjo, keluar lalu kembali untuk melihat hasil.

# Kriteria penerimaan dan evaluasi

Gunakan akun baru, warga lama, dua pemain bertetangga dan satu pengunjung. Ulangi skenario penting pada kondisi jaringan stabil, saat terputus dan sesudah masuk kembali.

|Situasi|Hasil wajib|
|---|---|
|Dua klaim kavling atau pembelian terakhir|Hanya satu berhasil. Tidak ada saldo terpotong pada pihak yang gagal.|
|Pembayaran renovasi dikirim ulang|Satu proyek, satu pengurangan bahan dan satu struk.|
|Pembantu keluar di tengah tugas|Kunci habis sesuai waktu. Pemilik dapat melanjutkan. Hadiah tidak berlipat.|
|Pemain kembali setelah beberapa hari|Jam kampung terkini, kebutuhan pribadi tetap, stok dan agenda dihitung sekali.|
|Pasangan diblokir ketika bertamu|Izin privat dicabut, tamu keluar dengan aman, akses anak tidak membuka lokasi pihak yang memblokir.|
|Kampung kosong atau seluruh kavling terisi|Layanan dasar aktif. Pemain baru mendapat alternatif alamat.|
|Suara seri atau kuorum gagal|Hasil sesuai aturan musyawarah. Tidak ada pencairan dana proyek yang belum disetujui.|

## Indikator yang menentukan revisi

Catat waktu sampai peti pertama digunakan, pilihan hasil panen, pembatalan biaya, renovasi pertama, bantuan selesai dan alasan pemain kembali. Bandingkan warga undangan dengan pemain baru. Hitung D1 dan D7 berdasarkan hari nyata sesudah sesi pertama, terpisah dari pergantian hari kampung.

Pada uji awal sepuluh pemain, minta sedikitnya tujuh mengenali rumah dari jalan dan menjelaskan satu tujuan berikutnya. Jika gagal, perbaiki ciri rumah atau konsekuensi keputusan. Jangan menambah fitur sekadar untuk menaikkan durasi sesi.

> Syarat rilis • Hentikan perluasan jika ada duplikasi uang, kehilangan kepemilikan, akses privat tanpa izin atau progres dasar yang memerlukan pemain lain.