# Desain: Batas Jajan Bulanan (putaran 2)

Tanggal: 2026-12-15. Disetujui pemilik lewat percakapan ("Cocok, gas").

## Tujuan
Pemilik tahu sekilas, tiap membuka aplikasi, berapa sisa uang jajan bulan ini, tanpa langkah tambahan saat mencatat.

**Bukan tujuan:** notifikasi, batas terpisah per kategori, batas per minggu, riwayat batas bulan lalu, perubahan pada Catat.

**Anti-tujuan:** angka "sisa" yang menyesatkan karena bayar kos atau UKT ikut terhitung; Catat menjadi lebih lambat.

Catatan: spesifikasi utama menaruh "anggaran" di luar v1. Pemilik memilih fitur ini sesudahnya, jadi bagian itu diperbarui.

## Yang dilihat pemilik

**Beranda**, di bawah Total saldo dan pil bulan ini:

```
Jajan bulan ini                 sisa Rp 320.000
████████████░░░░░░░░
Rp 480.000 dari Rp 800.000 · ± Rp 18.000/hari
```

- Batang hijau; oranye mulai 80% terpakai; merah bila melewati batas, dengan tulisan "Lewat Rp …" sebagai ganti sisa. Arti tidak hanya lewat warna.
- Per hari = sisa ÷ hari yang tersisa di bulan ini (hari ini termasuk), dibulatkan ke bawah ke ribuan. Tidak ditulis bila hasilnya di bawah Rp 1.000, di hari terakhir bulan (sama dengan sisa), atau bila sudah lewat batas.
- Bulan = bulan kalender WIB, sama dengan "Keluar bulan ini"; hitungan mulai dari nol tiap tanggal 1.
- Batas belum diisi → Beranda tetap seperti sebelumnya, tanpa kotak kosong.

**Pengaturan**, bagian "Batas jajan": kolom nominal per bulan, daftar centang kategori pengeluaran yang dihitung, dan tombol Simpan. Nominal dikosongkan = fitur mati; pilihan kategorinya tetap diingat.

## Aturan hitungan
- Yang dihitung: transaksi pengeluaran bulan ini yang kategorinya dicentang. Pemasukan dan transfer tidak pernah dihitung. Biaya admin transfer ikut kategorinya ("Biaya admin").
- Awalnya semua kategori dicentang kecuali Kos, Kuliah, dan Biaya admin.
- Yang disimpan adalah kategori yang **tidak** dihitung, supaya kategori baru otomatis ikut dihitung.

## Pendekatan
1. **`user_metadata` akun** seperti nama panggilan (dipilih): tanpa tabel baru, ikut di semua perangkat. Kekurangan: tanpa riwayat per bulan.
2. Tabel `budgets`: bisa per bulan dan per kategori, tetapi butuh perubahan database produksi untuk satu angka.
3. `localStorage`: paling mudah, tetapi HP dan laptop berbeda.

Bentuk data: `user_metadata.snack_limit = { amount: number | null, excluded: string[] }`. Bentuk yang rusak dianggap belum diatur.

## Batasan
Tanpa perubahan skema database, tanpa pustaka baru, teks berbahasa Indonesia, zona waktu Asia/Jakarta.

## Diserahkan ke pembangun
Nada oranye, jarak, dan tata letak daftar centang.
