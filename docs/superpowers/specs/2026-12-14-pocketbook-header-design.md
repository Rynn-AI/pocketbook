# Pocketbook — Header dan logo (desain singkat)

Tanggal: 2026-12-14 · Status: disetujui pemilik · Mengubah §5.6 Navigasi di `2026-12-13-pocketbook-design.md` dan menu di `2026-12-14-pocketbook-beranda-design.md`.

## Maksud
Aplikasi punya identitas di atas layar, yaitu logo asli Pocketbook, dan Pengaturan pindah dari menu utama ke ikon di pojok kanan atas. Menu bawah jadi lebih ringkas. Logo asli (`public/icons/logo.svg`, sama dengan file yang dikirim pemilik) sejauh ini baru dipakai untuk ikon PWA. Di dalam aplikasi masih tampil logo sementara, yaitu koin hijau berhuruf "P".

## Yang dibangun
```
HP
┌───────────────────────────────┐
│ [logo] Pocketbook          ⚙  │  ← header, tiap halaman
│ Selamat pagi!                 │
│ ...                           │
│  Beranda  Kuliah  (+)  Uang   │  ← bilah bawah
└───────────────────────────────┘
```
- **Header di HP** (lebar < 768px) di semua halaman aplikasi:
  - Kiri: logo asli plus tulisan "Pocketbook", yang menuju Beranda `/`.
  - Kanan: tombol ikon roda gigi yang menuju `/pengaturan`, dengan label aksesibel "Pengaturan".
  - Header ikut tergulung bersama halaman, tidak menempel di atas.
- **Bilah bawah HP:** Beranda · Kuliah · + · Uang. Empat kolom, jadi tombol + ada di kolom ketiga *(pilihan pemilik)*.
- **Laptop:**
  - Sidebar memakai logo asli dan menu yang sama (Beranda, Kuliah, Catat cepat, Uang).
  - Pengaturan pindah ke bagian paling bawah sidebar, terpisah dari menu utama, dan tetap disorot saat halamannya aktif.
  - Header HP tidak tampil di laptop.
- **Logo asli di semua tempat** komponen `Brand` dipakai: halaman login dan sidebar.

## Bukan tujuan
- Header yang menempel di atas.
- Judul halaman di header.
- Menu tambahan.
- Mengubah warna logo agar mengikuti palet aplikasi.

## Pendekatan
1. **Logo sebagai komponen SVG inline dengan bentuk yang sama dengan `public/icons/logo.svg`** — *pilihan penulis.* Tidak ada permintaan jaringan, tidak ada lompatan tata letak, dan tetap tajam di semua ukuran.
2. `next/image` ke `/icons/logo.svg` — satu permintaan tambahan, dan SVG otomatis tidak dioptimasi. Tidak ada manfaat tambahan.

Untuk bilah bawah, pemilik memilih **Beranda · Kuliah · + · Uang** (semua menu tetap sekali ketuk, + agak ke kanan). Alternatif yang ditolak: Kuliah · + · Uang, dengan Beranda lewat logo.

## Diserahkan ke pembangun
Ukuran logo dan jarak header, asal selaras dengan gaya krem + sage yang ada. Tata letak bagian bawah sidebar juga diserahkan.

## Pembaruan: pita gradasi hijau tua
Setelah header jadi, pemilik minta header dan sapaan Beranda diberi gradasi. Dari tiga contoh (hijau tua warna logo, sage lembut ke krem, sage ke kuning), pemilik memilih **hijau tua**.
- Gradasi `#107669` (hijau tua logo) ke `#4d6a2b` (zaitun), mendatar. Teks `#fbf7ec`, teks redup `#e6eedb`; kontras minimal 4,6:1.
- HP: header jadi pita dari tepi ke tepi, mulai dari atas layar, sudut bawah membulat. Di Beranda sapaan dan tanggal ikut di dalam pita yang sama, menyambung tanpa garis. Di halaman lain pitanya hanya setinggi header.
- Laptop: header tetap tersembunyi; sapaan Beranda tampil sebagai kartu bergradasi.
- Logo di atas pita diberi garis tipis krem agar ubinnya tidak menyatu dengan hijau.
- Warna bilah status/tema PWA (`THEME_COLOR`) tidak diubah.
