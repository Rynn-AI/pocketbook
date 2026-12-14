# Putaran 1 fitur tambahan — desain singkat

Tanggal: 2026-12-14 · Status: disetujui pemilik (pilih ide 2, 3, 7, 8 untuk putaran ini; favorit "Otomatis dari riwayat").

## Maksud
Pemilik memilih fitur tambahan dari daftar ide. Putaran 1 berisi yang tidak mengubah database: dua sentuhan tampilan (status bar, saldo bergulir) dan dua percepatan mencatat (kategori menurut jam, jajan favorit). Ukuran keberhasilan dari spec utama: mencatat jajan di HP di bawah ±10 detik.

## Yang dibangun
- **Status bar hijau tua (7).** Bilah status HP berwarna `#107669` (awal gradasi pita header) di semua halaman aplikasi; halaman login tetap krem. Aplikasi yang dipasang juga memakai hijau tua.
- **Saldo bergulir (8).** Angka Total saldo di Beranda dan Uang bergulir naik saat tampil: tiap digit berputar dari 0 ke angkanya (±0,9 detik), seperti odometer. Hanya Total saldo; kartu dompet tidak. Tanpa animasi bila "kurangi gerakan" aktif; pembaca layar mendapat angka lengkap.
- **Kategori menurut jam (3).** Di Catat, kategori yang otomatis terpilih adalah kategori yang paling sering dicatat di sekitar jam sekarang (selisih ≤ 60 menit, 30 hari terakhir, minimal 2 kali). Bila belum ada pola, tetap kategori transaksi terakhir (perilaku sekarang). Dompet tetap dari transaksi terakhir.
- **Jajan favorit (2).** Di atas kolom Nominal (tab Pengeluaran, bukan mode ubah) muncul maksimal 4 tombol seperti "Kopi · 15rb · Cash". Dibentuk otomatis: kombinasi kategori + nominal + dompet + catatan yang sudah dicatat minimal 3 kali dalam 60 hari terakhir, diurutkan dari yang paling sering. Sekali ketuk langsung tersimpan untuk hari ini; lalu muncul "Tersimpan · Batalkan" selama 6 detik.

## Bukan tujuan
- Mengatur favorit secara manual, atau favorit untuk pemasukan/transfer.
- Menyimpan jam transaksi terpisah: jam diambil dari waktu transaksi dicatat (`created_at`).
- Mengubah gaya status bar iPhone (`apple-mobile-web-app-status-bar-style`).

## Batasan
- Tanpa perubahan skema database.
- Zona waktu Asia/Jakarta untuk jam dan tanggal.
- Favorit dari dompet yang diarsipkan tidak ditampilkan.

## Pendekatan
- Saldo bergulir: **digit odometer dengan animasi CSS** — *dipilih*: tampil benar tanpa JavaScript, tidak berkedip saat halaman pertama dimuat dari server, dan berulang tiap halaman tampil lagi. Alternatif hitung naik dengan JavaScript (angka 0 → saldo) ditolak: pada pemuatan pertama angka akhir sudah tergambar dari server, lalu meloncat ke 0 sebelum naik.
- Favorit: **otomatis dari riwayat** (pilihan pemilik), tanpa tabel baru. Alternatif favorit yang dipilih sendiri ditolak pemilik.
- Status bar: warna lewat `viewport.themeColor` di tata letak `(app)`, sehingga halaman login tetap krem.

## Diserahkan ke pembangun
Kurva dan jeda animasi digit, tata letak tombol favorit, teks pembatalan.
