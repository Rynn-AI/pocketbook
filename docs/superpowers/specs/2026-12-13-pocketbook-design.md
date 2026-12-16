# Pocketbook: Dokumen Desain

*Pocketbook: your wallet and your lecture notes, in one place.*

Tanggal: 2026-12-13
Status: disetujui pemilik (2026-12-13)

## 1. Maksud dan alasan

Pemilik adalah mahasiswa semester 1 BINUS yang tinggal di kos. Ada dua hal yang selama ini belum tertata:

1. **Uang.** Saldo masuk dan keluar serta tabungan tidak tercatat. Uang saku masuk lewat transfer bank, lalu sebagian ditarik ke cash untuk jajan, jadi uangnya tersebar di beberapa "dompet".
2. **Kuliah.** Belum ada catatan atau rangkuman materi. Foto papan tulis dan dokumen proyek tersebar dan tidak terhubung ke jadwal.

Solusinya adalah satu aplikasi pribadi yang bisa dibuka dari laptop dan diinstal di HP Android, dengan data yang sama di kedua perangkat. Bagian kuliah berfungsi seperti "Google Calendar + catatan", dan aplikasi mengingatkan sebelum kuliah.

Ini juga **proyek pertama pemilik**. Dia akan membangunnya dengan cara vibe coding, dan repo publiknya di GitHub menjadi portofolio. Aplikasi akan dikembangkan terus seiring waktu, jadi versi 1 harus kecil, rapi, dan mudah dilanjutkan.

## 2. Sasaran, bukan-sasaran, anti-sasaran

**Sasaran (v1)**
- Mencatat pemasukan, pengeluaran, dan pemindahan uang antardompet, dengan saldo tiap dompet selalu benar.
- Melihat jadwal kuliah dalam tampilan kalender.
- Mencatat topik, foto papan tulis, dan rangkuman di setiap sesi kuliah, serta menyimpan dokumen penting (misalnya dokumen proyek kelompok) per mata kuliah.
- Menerima notifikasi di HP sebelum hari kuliah.
- Dibuka dari browser laptop dan diinstal sebagai aplikasi (PWA) di Android. Data selalu sinkron.
- Kodenya rapi untuk dijadikan portofolio di repo GitHub publik.

**Bukan sasaran (v1)**
- Fitur AI, termasuk chat, rangkuman otomatis, dan membaca foto. Pemilik sudah memutuskan tidak memakainya.
- Impor otomatis dari BinusMaya (lihat Batasan).
- Menyimpan PPT materi kuliah. Semua PPT sudah ada di BinusMaya, jadi aplikasi ini cukup mencatat topik materinya.
- Aplikasi di Play Store atau file APK.
- Banyak pengguna atau berbagi data. Hanya ada satu pengguna, yaitu pemilik.
- Mode offline penuh. v1 butuh internet untuk menyimpan.
- Anggaran (budget) per kategori, grafik lanjutan, dan ekspor laporan. *(Batas jajan bulanan sederhana ditambahkan kemudian, lihat §5.3.)*
- Acara kalender selain kuliah, tugas, dan ujian. (Tugas dan ujian ditambahkan 2026-12-16; lihat `2026-12-16-pocketbook-tugas-ujian-design.md`.)

**Anti-sasaran** (gagal walaupun secara teknis berjalan)
- Mencatat satu pengeluaran di HP terasa lambat atau ribet. Kalau mencatat jajan butuh lebih dari sekitar 10 detik, aplikasi akan berhenti dipakai.
- Data pribadi (keuangan, catatan, file) ikut masuk ke repo publik, atau bisa diakses orang lain lewat URL aplikasi.
- Transfer antardompet terhitung sebagai pengeluaran, sehingga total jajan bulanan salah.
- Proyek terlalu besar untuk diselesaikan pemula, lalu berhenti di tengah jalan.

## 3. Batasan

- **HP Android.** Notifikasi web push ke PWA yang terinstal bisa diandalkan di Android. iPhone tidak menjadi target.
- **Biaya nol.** Semua layanan memakai paket gratis. Penyimpanan file gratis terbatas (sekitar 1 GB di Supabase), jadi penggunaan penyimpanan harus dihemat dan terlihat (lihat §5.4).
- **BinusMaya.** Tidak ditemukan fitur resmi untuk mengekspor jadwal BinusMaya ke format kalender (.ics). v1 memakai input jadwal manual satu kali per semester. Impor bisa ditambahkan nanti kalau ternyata ada caranya.
- **Repo publik.** Semua kunci rahasia disimpan di environment variable, dan repo hanya berisi `.env.example`. Tidak ada data asli di repo, termasuk data contoh yang berisi angka sungguhan.
- **Pembangun pemula yang memakai AI.** Pilih teknologi yang umum dan banyak dokumentasinya, struktur yang jelas, dan sedikit "keajaiban".
- **Mata uang** hanya Rupiah, disimpan sebagai bilangan bulat tanpa desimal.

## 4. Pendekatan

Ada tiga cara yang dipertimbangkan. Semuanya memakai satu database online bersama.

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| **1. Satu aplikasi web yang bisa diinstal (PWA)** | Satu kode untuk laptop dan HP. Ada ikon di layar HP, tampil layar penuh, dan bisa notifikasi di Android. Update langsung berlaku di semua perangkat. Paling ramah untuk vibe coding. | Bukan APK dan tidak ada di Play Store. Notifikasi butuh pengirim di sisi server. |
| 2. Expo/React Native (APK + web dari satu kode) | APK asli, dan notifikasi bisa dijadwalkan langsung di HP tanpa server. | Tampilan di laptop kurang enak. Setiap update perlu build dan instal ulang. Lebih sering bermasalah untuk pemula. |
| 3. Dua aplikasi terpisah (Android + web) | Masing-masing optimal di perangkatnya. | Kode dua kali lipat. Risiko tinggi berhenti di tengah jalan. |

**Pilihan pemilik: Pendekatan 1 (PWA).** Alasannya: di HP tetap terasa seperti aplikasi, data terhubung dengan laptop, hanya ada satu kode yang mudah dikembangkan sendiri, dan hasilnya satu repo yang rapi untuk portofolio.

## 5. Desain

### 5.1 Teknologi *(keputusan penulis; pemilik menyerahkan pilihan teknis)*
- **Next.js** (App Router, TypeScript) + **Tailwind CSS**, karena paling umum dan dokumentasinya paling banyak.
- **Supabase** untuk database Postgres, login, penyimpanan file, dan pekerjaan terjadwal. Row Level Security wajib aktif di semua tabel, sehingga hanya pemilik yang bisa membaca dan menulis datanya.
- **Vercel** untuk hosting, deploy otomatis dari GitHub.
- **Web Push** (kunci VAPID) dengan service worker untuk notifikasi. Pengirimnya berjalan terjadwal di sisi server. Mekanisme penjadwalnya diserahkan ke pembangun, tetapi harus bisa berjalan minimal setiap 15 menit di paket gratis.
- Tampilan **berbahasa Indonesia**, dirancang untuk HP dulu (mobile-first), dan tetap nyaman di layar laptop.

### 5.2 Login
- Satu akun pemilik, login lewat Supabase Auth dengan email. Metodenya (magic link atau password) diserahkan ke pembangun.
- Pendaftaran publik dimatikan setelah akun pemilik dibuat.
- Semua halaman wajib login, kecuali halaman login itu sendiri.
- Setiap baris data menyimpan `user_id`, dan aturan akses (RLS) ditulis per pengguna, bukan dikunci ke satu akun tertentu. Dengan begitu, demo publik bisa ditambahkan nanti tanpa merombak skema (lihat §5.7). *(keputusan penulis)*

### 5.3 Bagian Uang

**Dompet**
- Atributnya: nama, grup, saldo awal, warna atau ikon, dan status arsip.
- Grup default: *Cash*, *Bank*, *E-wallet*, *Tabungan*. Pemilik bisa menambah atau mengganti nama grup.
- **Tabungan adalah dompet biasa di grup Tabungan.** "Menabung" berarti transfer ke dompet tersebut. *(usul penulis, sudah disampaikan ke pemilik)*
- Saldo tidak disimpan, tetapi dihitung dari saldo awal ditambah semua transaksi, supaya tidak pernah meleset.

**Transaksi**, ada tiga jenis:
- *Pemasukan*: dompet, jumlah, kategori, tanggal, catatan opsional.
- *Pengeluaran*: dompet, jumlah, kategori, tanggal, catatan opsional.
- *Transfer*: dompet asal, dompet tujuan, jumlah, tanggal, catatan opsional, dan **biaya admin opsional**. Biaya admin dicatat sebagai pengeluaran terpisah dari dompet asal dengan kategori "Biaya admin".
- **Transfer tidak dihitung sebagai pemasukan maupun pengeluaran** di ringkasan mana pun.
- Semua transaksi bisa diedit dan dihapus.

**Kategori**: daftar default yang bisa diedit.
- Pengeluaran: Makan & Minum, Transport, Kos, Kuliah, Pulsa & Internet, Belanja, Hiburan, Biaya admin, Lainnya.
- Pemasukan: Uang saku, Kerja, Hadiah, Lainnya.

**Tampilan**
- *Beranda uang*: total saldo, saldo per grup dan per dompet, serta pengeluaran bulan ini.
- *Riwayat*: daftar transaksi per tanggal, dengan filter dompet, kategori, dan bulan.
- *Ringkasan bulanan*: total pemasukan, total pengeluaran, dan pengeluaran per kategori. Daftar atau batang sederhana sudah cukup.
- *Batas jajan bulanan* (opsional): diatur di Pengaturan, sisanya tampil di Beranda; lihat `2026-12-15-pocketbook-batas-jajan-design.md`.

**Catat cepat** (wajib, kunci anti-sasaran)
- Tombol "+" yang selalu terlihat di HP.
- Urutan formnya: jumlah dulu dengan keyboard angka, lalu kategori, lalu dompet.
- Dompet yang terakhir dipakai sudah terpilih otomatis; kategori mengikuti kebiasaan di jam itu (bila belum ada pola, yang terakhir dipakai); tanggal default hari ini.
- Jajan yang dicatat minimal 3 kali dalam 60 hari muncul sebagai tombol sekali ketuk, dengan pilihan Batalkan; lihat `2026-12-14-pocketbook-putaran-1-design.md`.
- Pengeluaran biasa harus bisa disimpan dalam beberapa ketukan.

```
┌──────────────────────────┐
│  Pengeluaran ▾           │
│                          │
│      Rp 15.000           │
│                          │
│ [Makan] [Transport] [..] │
│ Dompet: Cash ▾           │
│ Catatan (opsional)       │
│                          │
│      [ Simpan ]          │
└──────────────────────────┘
```

### 5.4 Bagian Kuliah

**Struktur**
```
Semester (nama, tanggal mulai–selesai)
 └─ Mata kuliah (nama, kode opsional, warna, dosen opsional)
     ├─ Jadwal mingguan (hari, jam mulai–selesai, ruangan/online, kelas)
     ├─ Dokumen penting (file apa pun, misalnya proposal atau laporan proyek kelompok; bisa banyak, masing-masing dengan judul)
     └─ Sesi (nomor, tanggal & jam, topik/materi)
          ├─ Foto papan tulis (bisa banyak)
          └─ Catatan/rangkuman (teks yang diketik pemilik)
```
- Dokumen penting disimpan di level **mata kuliah**, bukan di sesi, karena proyek kelompok biasanya berjalan lintas beberapa sesi. *(keputusan penulis)*
- Saat jadwal mingguan diisi, aplikasi **membuat sesi otomatis** untuk setiap minggu di rentang semester, bernomor Sesi 1, 2, 3, dan seterusnya. Satu mata kuliah bisa punya lebih dari satu jadwal per minggu.
- Satu sesi bisa digeser tanggal atau jamnya, dibatalkan, atau ditambahkan secara manual, misalnya untuk kelas pengganti. Mengubah satu sesi tidak mengubah sesi lain.
- Pemilik bisa berganti semester. Data semester lama tetap tersimpan.

**Aturan sesi** *(keputusan penulis)*
- Semester punya daftar **minggu libur/ujian** (rentang tanggal). Minggu-minggu ini dilewati saat sesi dibuat otomatis.
- Nomor sesi **disimpan sebagai angka biasa** dan diisi otomatis berurutan per mata kuliah. Pemilik bisa mengubahnya supaya cocok dengan penomoran BinusMaya. Nomor tidak pernah diubah otomatis setelah sesi dibuat.
- Sesi yang dibatalkan tetap ada dengan status "batal", dan nomornya tidak dipakai ulang. Sesi tambahan yang dibuat manual mendapat nomor yang diisi pemilik, dengan default nomor terbesar + 1.
- Sesi kuliah online tetap punya tanggal dan jam, sama seperti sesi tatap muka.
- Kalau jadwal mingguan diubah di tengah semester, hanya **sesi yang akan datang dan masih kosong** (tanpa topik, foto, atau catatan) yang dibuat ulang. Sesi yang sudah lewat atau sudah berisi tidak diubah.

**Tampilan**
- *Hari ini*: kuliah hari ini dan besok. Ini jadi layar pembuka bagian kuliah.
- *Kalender*: tampilan minggu (utama) dan bulan, dengan warna per mata kuliah. Tugas dan ujian tampil di harinya.
- *Tugas*: daftar tugas (bisa dicentang) dan ujian per mata kuliah; yang terdekat juga tampil di Beranda. Lihat `2026-12-16-pocketbook-tugas-ujian-design.md`.
- *Mata kuliah*: daftar sesi beserta tanda apakah sesi sudah ada foto atau catatan, plus tab **Dokumen** (bisa dibuka atau diunduh).
- *Sesi*: topik, foto (bisa diperbesar), dan catatan. Di sesi yang sama juga ada tautan cepat ke **sesi sebelumnya** dari mata kuliah itu. *(usul penulis)*

**Unggah**
- Di HP, foto bisa diambil langsung dari kamera atau dipilih dari galeri.
- Foto **dikompres di perangkat sebelum diunggah**. Contoh target: sisi terpanjang sekitar 1600 px, JPEG. Angka persisnya diserahkan ke pembangun.
- Dokumen penting diunggah apa adanya dengan batas ukuran per file. Angka batasnya diserahkan ke pembangun, dengan menyesuaikan paket gratis. Kalau penyimpanan hampir penuh, aplikasi menampilkan peringatan.
- Pengaturan menampilkan **jumlah penyimpanan yang terpakai**.
- Semua file privat dan hanya bisa diakses pemilik lewat URL bertanda tangan (signed URL).

**Catatan**: teks biasa dengan format sederhana (judul, daftar, tebal), dan tersimpan otomatis. Editor yang dipakai diserahkan ke pembangun.

### 5.5 Pengingat
- Setiap hari pada **jam pengingat** (default 20.00 WIB, bisa diubah), kalau besok ada kuliah, HP menerima notifikasi seperti ini:
  *"Besok ada 2 kuliah: Character Building 09.00, Algoritma 13.00. Jangan lupa belajar!"*
- Mengetuk notifikasi membuka tampilan *Hari ini/Besok*.
- Sesi yang dibatalkan tidak ikut diingatkan, dan sesi yang digeser memakai jadwal barunya.
- Pengingat bisa dinyalakan atau dimatikan di Pengaturan, beserta tombol "kirim notifikasi tes".
- Zona waktu tetap: Asia/Jakarta.

### 5.6 Navigasi
- Di HP ada header berisi logo Pocketbook (menuju Beranda) di kiri dan ikon **Pengaturan** di kanan, serta bilah bawah dengan menu: **Beranda** · **Kuliah** · **+** (catat cepat) · **Uang**. Beranda adalah halaman pertama setelah login (sapaan + ringkasan Kuliah dan Uang); lihat `2026-12-14-pocketbook-beranda-design.md`.
- Di laptop, menu yang sama tampil sebagai sidebar dengan logo di atas dan **Pengaturan** di bagian paling bawah; lihat `2026-12-14-pocketbook-header-design.md`.
- Pindah menu Beranda · Kuliah · Catat · Uang menggeser isi halaman sesuai urutan menu; menu aktif ditandai gundukan putih yang meluncur ke menu yang diketuk; tombol + rata di bilah dan lingkaran hijaunya melebar menutup layar sebelum Catat tampil; lihat `2026-12-14-pocketbook-animasi-menu-design.md`.

### 5.7 Repo dan portofolio
- Nama aplikasi dan repo: **Pocketbook** (`pocketbook`). Nama aplikasinya berbahasa Inggris, tetapi tampilan di dalamnya tetap berbahasa Indonesia.
- Repo publik di GitHub milik pemilik, berisi README dengan deskripsi, tangkapan layar, teknologi yang dipakai, dan cara menjalankan secara lokal.
- Ada `.env.example` dan skema database dalam bentuk migrasi yang tersimpan di repo.
- **v1 tidak punya demo publik.** Portofolio ditampilkan lewat README dan tangkapan layar yang memakai data palsu, ditambah satu skrip untuk mengisi data palsu tersebut. Demo publik dengan akun tamu dan database terpisah bisa ditambahkan nanti, karena skemanya sudah per pengguna (lihat §5.2). *(keputusan penulis)*
- Dokumen ini disimpan di `docs/superpowers/specs/`.

## 6. Keputusan pemilik
- Membangun sendiri dengan vibe coding. Repo GitHub menjadi portofolio.
- Ada banyak dompet yang bisa dikelompokkan, serta transfer antardompet.
- Struktur kuliahnya: Semester → Mata kuliah → Sesi. Tiap sesi berisi topik materi, foto papan tulis, dan rangkuman. PPT tidak disimpan karena sudah ada di BinusMaya. Dokumen penting seperti dokumen proyek kelompok bisa disimpan.
- Semua fitur di dokumen ini masuk v1, tanpa tenggat khusus. Fitur tambahan menyusul seiring waktu.
- Tidak ada fitur AI.
- Ada pengingat sebelum kuliah, berfungsi seperti "Google Calendar + catatan".
- HP Android harus terasa seperti aplikasi, dan HP dengan laptop harus terintegrasi.
- Pendekatan yang dipilih: PWA.

## 7. Diserahkan ke pembangun
- Detail tampilan visual dan komponen UI.
- Mekanisme penjadwal notifikasi dan login, selama memenuhi §5.1–5.2 dan §5.5.
- Skema tabel persisnya, selama mengikuti struktur §5.3–5.4.
- Angka kompresi foto dan batas ukuran file.
- Editor catatan.
- Cara memecah pekerjaan menjadi tahap yang bisa dirilis bertahap. Saran urutan: login dan kerangka PWA → Uang → Kuliah → Pengingat.
