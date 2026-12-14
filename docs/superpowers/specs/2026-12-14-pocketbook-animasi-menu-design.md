# Animasi pindah menu dan tombol + — desain singkat

Tanggal: 2026-12-14 · Status: disetujui pemilik ("Tombol + pakai A, setengah menyembul. Animasinya gas.")

## Maksud
Pemilik ingin perpindahan antar menu Beranda, Kuliah, dan Uang terasa hidup, dan saat tombol + ditekan, lingkaran hijaunya melebar memenuhi layar sebelum halaman Catat muncul. Pemilik juga melihat tombol + tampak berat ke bawah dan lingkarannya seperti terpotong.

## Yang dibangun
- **Geser antar menu.** Ketuk menu di kanan menu aktif: isi halaman bergeser ke kiri, halaman baru masuk dari kanan. Ketuk menu di kiri: kebalikannya. Geser ±60px sambil memudar, sekitar 0,4 detik. Urutan mengikuti menu: Beranda · Kuliah · Catat · Uang. Pita hijau di atas, bilah bawah, dan sidebar diam. Berlaku untuk bilah bawah HP dan sidebar laptop.
- **Tombol +.** Lingkaran hijau sage melebar dari tombol + sampai menutup layar (±0,38 detik), lalu memudar (±0,22 detik) dan halaman Catat tampak. Halaman Catat dimuat bersamaan di balik lingkaran. Hanya untuk tombol + di HP; "Catat cepat" di sidebar laptop ikut aturan geser biasa.
- **Bentuk tombol + (pilihan A).** Pusat lingkaran tepat di tepi atas bilah bawah (setengah menyembul), bayangan gelap di bagian bawah dalam lingkaran dibuang, cincin krem tebal diganti garis tipis warna kartu dan bayangan lembut.

## Bukan tujuan
- Animasi untuk tombol kembali/gestur geser balik browser (Next.js tidak menganimasikan navigasi riwayat).
- Animasi antar sub-halaman (Hari ini/Kalender/Mata kuliah, halaman di dalam Uang) atau tautan selain menu.
- Animasi saat keluar dari Catat.

## Batasan
- Semua animasi mati bila pengaturan "kurangi gerakan" aktif.
- Browser tanpa dukungan View Transitions tetap berpindah halaman seperti sekarang, tanpa animasi geser.
- Lingkaran hijau tidak boleh tertinggal di layar: bila halaman Catat tak kunjung tampil, lingkaran tetap memudar setelah batas waktu.

## Pendekatan
1. **Geser lewat `<ViewTransition>` React + `transitionTypes` pada `<Link>` (bawaan Next.js 16.5 / React 19.3)** — *dipilih.* Tanpa library; arah ditentukan menu yang diketuk.
2. Animasi CSS saat halaman dipasang, arah disimpan di state tata letak — jalan di semua browser, tetapi halaman lama tidak bisa ikut bergeser keluar. Ditolak.

Untuk tombol +: lapisan lingkaran milik sendiri (Web Animations) di atas layar, bukan View Transitions, karena yang diminta adalah warna hijau tombol yang melebar, bukan halaman Catat yang terbuka melingkar. Pembungkus geser dipasang di `(app)/template.tsx` (dipasang ulang hanya saat bagian teratas berganti), bukan di tiap `page.tsx`.

## Diserahkan ke pembangun
Kurva percepatan, z-index, dan batas waktu lingkaran hijau.

## Pembaruan: gundukan putih penanda menu (2026-12-14)

Status: disetujui pemilik lewat demo ("Sudah, gas"). Menggantikan bentuk tombol + pilihan A di atas.

- **Penanda menu aktif.** Garis tipis di atas ikon diganti gundukan putih (warna kartu, bergaris tepi seperti bilah) yang menonjol ±20px di atas bilah pada kolom menu aktif. Ikon menu aktif naik ke gundukan dan sedikit membesar; label tetap di bawah.
- **Meluncur.** Saat pindah menu, gundukan meluncur ke kolom tujuan (±0,5 detik, sedikit memantul) begitu menu diketuk, tanpa menunggu halaman dimuat. Ctrl/klik tengah tidak menggeser gundukan.
- **Tombol +.** Rata di bilah seperti menu lain: lingkaran hijau 40px, tidak menyembul. Saat Catat terbuka, gundukan pindah ke + dan tombolnya naik sedikit. Lingkaran hijau yang melebar saat ditekan tetap.
- **Pengaturan** (tidak ada di bilah): gundukan memudar di tempat.
- **"Kurangi gerakan"**: gundukan dan ikon pindah tanpa meluncur.
- Sidebar laptop dan geser isi halaman tidak berubah.

Pendekatan: satu elemen gundukan di dalam bilah bernama `bottom-nav` (ikut tergambar hidup selama transisi halaman), digeser per kolom dengan `translate`. Bagian gundukan di dalam bilah dipotong (`clip-path`), jadi warna bilah yang tembus pandang tetap sama dan garis tepi atas bilah tersambung ke lengkung gundukan. Alternatif: menggambar bilah sebagai satu path SVG yang lengkungnya dianimasikan — lebih mulus, tetapi animasi `d` belum didukung semua browser. Ditolak.
