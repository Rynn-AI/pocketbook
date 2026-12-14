# Pocketbook — Beranda (desain singkat)

Tanggal: 2026-12-14 · Status: disetujui pemilik · Melengkapi `2026-12-13-pocketbook-design.md` (§5.6 Navigasi berubah, lihat di bawah).

## Maksud
Sekali buka aplikasi, pemilik langsung disapa lalu melihat ringkasan Kuliah dan Uang di satu layar, tanpa pindah tab. Dari ringkasan itu baru masuk ke detail. Sekarang aplikasi langsung membuka halaman Uang.

## Yang dibangun
```
Selamat pagi, [nama]
Senin, 14 Desember

Kuliah hari ini                     Lihat semua
  09.00–10.40  Algoritma · R. 701
  13.00–14.40  Character Building · batal

Uang                                Lihat semua
  Total saldo  Rp1.250.000
  Keluar bulan ini Rp430.000 · Masuk Rp1.000.000
  3 transaksi terakhir
```
- **Beranda di alamat utama `/`.** Ini jadi halaman pertama setelah login, saat aplikasi PWA dibuka (`start_url` sudah `/`), dan saat pengguna yang sudah login membuka `/login`. Semua yang sekarang mengarah ke `/uang` sebagai "halaman awal" pindah ke `/`.
- **Sapaan** mengikuti jam Asia/Jakarta, ditambah nama panggilan:
  - pagi 04.00–10.59, siang 11.00–14.59, sore 15.00–17.59, malam 18.00–03.59
  - di bawahnya tanggal hari ini, misalnya "Senin, 14 Desember"
  - kalau nama belum diisi, sapaannya cukup "Selamat pagi!"
- **Nama panggilan** diisi di Pengaturan (maks 30 karakter, boleh dikosongkan).
- **Bagian Kuliah** (di atas, karena terikat jam hari ini):
  - Semua sesi hari ini tampil memakai kartu sesi yang sudah ada; sesi batal tetap tampil dengan tanda batal.
  - Kalau hari ini tidak ada sesi, yang tampil sesi besok dengan judul "Besok".
  - Kalau besok juga kosong, tampil "Tidak ada kuliah hari ini dan besok".
  - Kalau belum ada semester aktif, tampil ajakan "Buat semester dulu" yang menuju halaman Semester.
  - Tautan "Lihat semua" menuju `/kuliah`.
- **Bagian Uang:**
  - total saldo, keluar dan masuk bulan ini (aturan sama dengan halaman Uang: transfer tidak dihitung), dan 3 transaksi terakhir
  - kalau belum ada dompet, tampil ajakan menambah dompet
  - tautan "Lihat semua" menuju `/uang`
- **Menu jadi lima:** Beranda · Kuliah · + · Uang · Pengaturan, di bilah bawah HP dan di sidebar laptop. Tombol + tetap di tengah. Ini mengganti urutan di spec §5.6.
  - *Diganti oleh `2026-12-14-pocketbook-header-design.md`:* menu jadi empat (Beranda · Kuliah · + · Uang), + tidak lagi di tengah, dan Pengaturan pindah ke header HP serta bagian bawah sidebar. Sapaan Beranda kini ada di pita gradasi hijau tua.

## Tujuan, bukan tujuan, anti-tujuan
- Tujuan: ringkasan sekilas yang cepat terbuka dan tidak perlu di-scroll jauh di HP.
- Bukan tujuan: grafik, anggaran, statistik kuliah, atau widget yang bisa diatur sendiri.
- Anti-tujuan: beranda yang lebih lambat atau lebih ramai daripada halaman Uang dan Kuliah itu sendiri. Beranda juga tidak boleh menampilkan angka yang berbeda dari halaman aslinya.

## Batasan
- Tidak ada perubahan database. Gaya visual tetap palet krem + hijau sage yang sudah ada.
- Angka dan daftar memakai fungsi yang sama dengan halaman Uang dan Kuliah supaya selalu cocok.
- Next.js 16 dengan cacheComponents: isi halaman ada di dalam Suspense, dan waktu sekarang dibaca per request.

## Pendekatan yang dipertimbangkan
1. **Halaman Beranda baru di `/`, memakai ulang query dan komponen Uang/Kuliah** — *dipilih.* Satu tempat pembuka, angkanya sama dengan halaman aslinya, dan tidak ada data baru.
2. Menempelkan ringkasan di atas halaman Kuliah atau Uang — tidak butuh menu baru, tetapi tidak ada "pembuka", dan satu tab jadi campur aduk.
3. Ringkasan lewat notifikasi atau widget HP — di luar kemampuan PWA v1. Sebagian sudah direncanakan sebagai pengingat (§5.5).

Untuk nama panggilan:
1. **Disimpan di metadata akun Supabase (`user_metadata`)** — *pilihan penulis.* Tidak perlu migrasi, dan cukup untuk satu pengguna.
2. Tabel profil baru — lebih rapi kalau nanti ada banyak pengaturan per pengguna, tetapi perlu migrasi ke production.

## Diserahkan ke pembangun
- Cara membaca nama di server dengan cepat setelah diubah, misalnya klaim JWT setelah sesi disegarkan, atau `getUser()`.
- Ikon menu Beranda, susunan kartu, dan teks kosong yang persis.
- Pembagian komponen antara Beranda dan halaman Uang/Kuliah supaya tidak ada salinan logika.
