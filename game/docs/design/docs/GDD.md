# WargaLand — Game Design Document

**Version:** 1.0 · **Updated:** 2027-01-01 · [Fitur](#feature-index) · [Keputusan](#decisions) · [Riwayat](#change-log)

Simulasi kehidupan kampung Indonesia untuk browser ponsel dan desktop. Satu avatar, kamera isometrik Three.js, multiplayer realtime, 30 kavling per kampung dan satu hari bersama sekitar 30 menit.

Pulang dan lihat kebutuhan → pilih kegiatan → gunakan hasil untuk rumah atau hubungan → temukan kesempatan berikutnya. Pemain dapat berganti tujuan tanpa mengulang progres.

Status designed berarti rancangan. P0 dan P1 adalah sasaran MVP. Nilai numerik selain keputusan utama adalah parameter uji.

## Feature index

| Feature | Status | Scope | Summary | Docs |
|---|---|---|---|---|
| Identitas dan janji permainan | designed | Inti | Arah permainan | [Rancangan](features/visi/design.md) |
| Keputusan desain final | designed | Inti | Arah permainan | [Rancangan](features/keputusan/design.md) |
| Sepuluh menit pertama | designed | P0 | Arah permainan | [Rancangan](features/sesi/design.md) |
| Satu hari di kampung | designed | P1 | Kehidupan sehari-hari | [Rancangan](features/ritme/design.md) |
| Kebutuhan dan pemulihan | designed | P1 | Kehidupan sehari-hari | [Rancangan](features/kondisi/design.md) |
| Kavling, kampung dan kecamatan | designed | P1–P4 | Kehidupan sehari-hari | [Rancangan](features/dunia/design.md) |
| Denah yang bisa tumbuh | designed | P0–P3 | Rumah dan pembangunan | [Rancangan](features/rumah/design.md) |
| Proses membangun dan merenovasi | designed | P0–P3 | Rumah dan pembangunan | [Rancangan](features/bangun/design.md) |
| Biaya teras dan perkembangan rumah | designed | P1–P4 | Rumah dan pembangunan | [Rancangan](features/progres/design.md) |
| Pekerjaan yang dibutuhkan warga | designed | P1–P3 | Kerja dan ekonomi | [Rancangan](features/penghidupan/design.md) |
| Kebun, ternak dan eksplorasi | designed | P1–P3 | Kerja dan ekonomi | [Rancangan](features/panen/design.md) |
| Harga pasar dan penyangga NPC | designed | P2 | Kerja dan ekonomi | [Rancangan](features/pasar/design.md) |
| Usaha rumahan dan arus uang | designed | P2–P3 | Kerja dan ekonomi | [Rancangan](features/usaha/design.md) |
| Jadwal sebelum keluar | designed | P2 | Kerja dan ekonomi | [Rancangan](features/jadwal/design.md) |
| Keterampilan dan tujuan pribadi | designed | P2–P4 | Kerja dan ekonomi | [Rancangan](features/kemajuan/design.md) |
| Warga dengan rutinitas dan ingatan | designed | P1–P3 | Hubungan dan komunitas | [Rancangan](features/warga/design.md) |
| Pertemanan dan pasangan | designed | P2–P4 | Hubungan dan komunitas | [Rancangan](features/relasi/design.md) |
| Rumah tangga dan anak NPC | designed | P4 | Hubungan dan komunitas | [Rancangan](features/keluarga/design.md) |
| Persaingan dan penyelesaian konflik | designed | P3–P4 | Hubungan dan komunitas | [Rancangan](features/konflik/design.md) |
| Musyawarah dan proyek publik | designed | P3–P4 | Hubungan dan komunitas | [Rancangan](features/politik/design.md) |
| Acara yang membuat warga kembali | designed | P2–P4 | Hubungan dan komunitas | [Rancangan](features/acara/design.md) |
| Kontrol ponsel dan desktop | designed | P0–P4 | Pengalaman bermain | [Rancangan](features/antarmuka/design.md) |
| Bahasa visual, animasi dan suara | designed | P0–P4 | Pengalaman bermain | [Rancangan](features/presentasi/design.md) |
| Dunia bersama dan penyimpanan | designed | P0–P4 | Produksi dan pengujian | [Rancangan](features/server/design.md) |
| Performa, privasi dan pendapatan | designed | P0–P4 | Produksi dan pengujian | [Rancangan](features/operasi/design.md) |
| Urutan pengembangan solo | designed | Tahapan | Produksi dan pengujian | [Rancangan](features/rilis/design.md) |
| Kriteria penerimaan dan evaluasi | designed | Tahapan | Produksi dan pengujian | [Rancangan](features/uji/design.md) |

## Decisions

A3+A4, B3, C1, D4, E4, F4 dan G4 disetujui. [Ketentuan dan interpretasi](features/keputusan/design.md).

## Change log

2027-01-01 · WargaLand v1.0 menggantikan rancangan Kampung Kita LifeSim v0.1 dan mengintegrasikan GGP Rumah v1.
