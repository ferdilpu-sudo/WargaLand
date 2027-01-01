# WargaLand · Bali Utara

Diorama 3D wilayah pesisir Tejakula hingga bagian utara Danau Batur, sekitar 27,6 × 18,3 km. Gunakan sebagai peta regional dan dasar penataan level. Skala lingkungan cocok untuk pandangan udara. Detail jalan, rumah dan vegetasi masih perlu disesuaikan untuk kamera setinggi manusia.

## Menjelajah

Buka WargaLand_Bali.html dalam browser modern dengan WebGL 2 dan DecompressionStream. Seluruh data tertanam. Jika browser membatasi file lokal, jalankan `python -m http.server 8080 --bind 127.0.0.1` di folder berkas, lalu buka http://127.0.0.1:8080/WargaLand_Bali.html.

- Seret untuk memutar, klik kanan dan seret untuk menggeser. Gunakan roda tetikus atau dua jari untuk memperbesar. Klik ganda untuk memusatkan pandangan.
- Pilih **Lokasi** untuk mendekati satu dari delapan tempat. **Tur** berpindah otomatis. Tekan tombol bingkai untuk kembali.
- Buka **Lapisan** untuk mengatur relief. Tampilan awal melebihkan tinggi 2,35× agar lembah terbaca. Pilih 1× untuk skala asli. Mode Peta meratakan medan. Lapisan objek muncul saat lebar pandangan di bawah 7,2 km dalam mode 3D.
- Skala horizontal dan pembacaan koordinat pada layar merupakan perkiraan. Gunakan metadata untuk posisi presisi.

## Rancangan cerita · Giliran Air

Hujan pertama sudah turun di gunung. Di pesisir, karung garam yang biasanya ditukar dengan benih masih menumpuk. Seorang kurir menemukan dua catatan giliran air yang berbeda untuk kebun yang sama. Pemain menelusuri kekeliruan itu bersama warga. Nama tempat mengacu ke wilayah Bali. Tokoh, aktivitas, jalur cerita dan fasilitas berikut adalah rekaan untuk gim.

| Lokasi | Peristiwa | Dampak yang dirancang |
| --- | --- | --- |
| Tejakula | Pedagang menyerahkan satu karung garam dan catatan yang basah. | Pemain memilih jalur pantai atau jalur kebun. |
| Palisan | Bantu awak perahu menambal jaring sebelum pasang. | Perahu dapat mengantar bahan ke pesisir saat jalan terganggu. |
| Yeh Mampeh | Cocokkan bekas tinggi air pada batu dengan catatan pedagang. | Terungkap bahwa satu saluran tertutup ranting. |
| Kutuh | Tukang bambu memerlukan ukuran celah pada saluran. | Talang yang pas membuka aliran sementara. |
| Tajun | Petani harus memilih antara mengairi bibit atau menyelamatkan panen. | Pilihan mengubah stok benih atau harga pangan di pasar. |
| Gunung Penulisan | Saat kabut menipis, cari tanda asap dari penjaga kebun. | Jalur aman untuk angkutan terbuka di peta. |
| Bukit Catu | Perkuat jalan yang ambles dengan sisa bambu. | Pengiriman lewat darat kembali tersedia. |
| Danau Batur | Bandingkan buku musim milik awak perahu dengan catatan yang basah. | Catatan lama dikenali. Kembali ke Tejakula untuk menyepakati jadwal baru. |

Tur menampilkan gagasan misi tersebut. Simulasi perdagangan, NPC, tabrakan, navigasi karakter dan logika misi belum diterapkan.

## Integrasi aset

Bali.glb memakai meter, X ke timur, Y ke atas, Z ke selatan. Dalam Blender sumbu vertikal menjadi Z. Titik acuan UTM 50S tersedia di bali.json serta asset.extras. Easting = originUTM50S[0] + X, northing = originUTM50S[1] − Z. Untuk karakter, gunakan skala 1× dan uji pijakan dengan raycast ke DEMNAS. Perairan dan Penampang sebaiknya dikecualikan dari permukaan jalan kaki.

Medan disampel ulang ke 1.008 × 672 sel, sekitar 27 m per sel. Tekstur relief 3.333 × 2.199 dibuat dari data ketinggian dan klasifikasi lahan. Bangunan penyimpanan air Cubang 1 Kelompok Asah memakai perkiraan ukuran dari satu tapak OSM. Sebanyak 5.200 rumah, 32.737 tajuk pohon dan 3.037 kelapa ditempatkan secara prosedural. Lebar jalan, warna serta arsitektur merupakan interpretasi visual. Kemungkinan ada tumpang tindih atau celah pada lereng. Batas air mengikuti data vektor dengan ketinggian danau perkiraan.

## Membangun ulang

1. Gunakan Node 22 dan jalankan `npm install` di direktori ini. Jalankan `npx vite` untuk pengembangan atau `node pack.mjs` untuk membuat HTML mandiri dari Bali.glb.
2. Untuk membuat ulang GLB dari ZIP asli, pasang GDAL CLI termasuk gdal_translate serta paket Python numpy, scipy, pillow, shapely dan pyproj. Jalankan `python build.py /path/WargaLand_Bali_1707-64.zip`. ZIP asli tidak disertakan.
3. Untuk Blender 4.3, jalankan `blender -b -Y -P blender.py -- .` dari direktori berisi GLB.

## Sumber

Elevasi BIG DEMNAS 1707-64 dari berkas pengguna. CRS sumber diasumsikan WGS84 EPSG:4326 karena metadata tidak menyebutkannya secara eksplisit. Vektor © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Periksa izin distribusi DEMNAS dan kewajiban atribusi serta berbagi serupa yang berlaku sebelum publikasi. Peta ini untuk gim, tidak untuk navigasi atau survei.
