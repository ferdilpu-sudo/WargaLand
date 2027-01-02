# P2 · Jadwal gabungan

[GDD · Jadwal sebelum keluar](design/docs/features/jadwal/design.md) · [Laporan Agenda](p2-45.md)

Buka **Agenda → Penyiraman**, pilih petak kering, lalu tentukan kegiatan **Setelah menyiram**.

| Pilihan | Petak | Durasi nyata |
| --- | --- | --- |
| Siram saja | 1–3 | 5 menit per petak |
| Olah keripik | 1–2 | 5 menit per petak + 10 menit |
| Olah dan titip jual | 1 | 5 + 10 + 5 menit |

Titip jual tersedia online setelah pesanan pertama selesai dan meja kosong. Masukkan harga bulat per bungkus. Periksa estimasi biaya dan penerimaan jika kedua bungkus terjual. Uang masuk setelah pembelian.

**Simpan jadwal** memeriksa semua tugas sekaligus. Produksi menyisihkan dua singkong dari peti lalu tas dan satu minyak. Jika bahan, harga atau petak tidak valid, seluruh jadwal baru ditolak. Maksimal tiga tugas dan tidak ada pengulangan otomatis.

Penyiraman tidak memanen tanaman. Produksi memakai bahan yang sudah disisihkan sehingga membatalkan penyiraman tidak membatalkan produksi. Gunakan kontrol pembatalan di Dapur untuk mengembalikan bahan sebelum produksi selesai atau membatalkan titip jual saja. Jika meja penuh, hasil masuk rak peti atau paket klaim.

Uji dengan `npm run check` lalu `npm run e2e -- tests/table.spec.ts tests/schedule.spec.ts tests/kitchen.spec.ts -g 'Agenda queues|dry plots|one confirmation|buy oil'` setelah membuat HTML offline.
