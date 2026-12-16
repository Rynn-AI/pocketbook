# Desain: Tugas & Ujian (putaran 3)

Tanggal: 2026-12-16. Disetujui pemilik lewat percakapan ("Boleh, bangun"), termasuk menambah tabel `tasks` di Supabase produksi.

## Tujuan
Pemilik tidak melewatkan tenggat tugas dan jadwal ujian: semuanya di satu daftar, yang terdekat muncul di Beranda.

**Bukan tujuan:** notifikasi, lampiran file, tugas berulang, tugas tanpa mata kuliah, nilai.

## Yang dilihat pemilik
- **Tab "Tugas"** di Kuliah (Hari ini · Kalender · Tugas · Matkul; "Mata kuliah" disingkat supaya empat tab muat di 375px). Tombol Tambah, lalu kelompok: *Terlambat*, *7 hari ke depan*, *Nanti*, dan *Selesai (n)* yang tertutup (maksimal 20 terbaru).
- **Tugas** punya kotak centang. **Ujian** tanpa kotak centang, dengan ruang.
- **Form** (tambah dan ubah): jenis, mata kuliah, judul, tanggal wajib; jam, ruang (ujian), catatan opsional. Hapus lewat konfirmasi.
- **Beranda:** bagian "Tugas & ujian" di bawah Kuliah, maksimal 3. Tidak tampil bila kosong.
- **Kalender:** tampilan minggu menampilkan tugas/ujian di bawah kuliah hari itu; tampilan bulan memberi satu tanda wajik.

## Aturan
- Terlambat = tugas belum dicentang dan tanggalnya sebelum hari ini (WIB). Jam tidak memengaruhi; tugas hari ini tetap "Hari ini" sampai tengah malam.
- Ujian selesai sendiri setelah harinya lewat. Tugas selesai hanya bila dicentang.
- "7 hari ke depan" = hari ini sampai 7 hari lagi. Nama "Minggu ini" di usulan diganti karena hari Senin depan bukan minggu ini.
- Beranda: bila ada yang terlambat sekaligus yang akan datang, yang akan datang selalu dapat minimal 2 tempat, supaya ujian besok tidak tertutup tugas lama.
- Tugas dari semester mana pun tampil sampai selesai atau dihapus. Pilihan mata kuliah di form = semester aktif.

## Data
Tabel baru `public.tasks`: `course_id` (wajib, cascade), `kind` ('tugas' | 'ujian'), `title`, `due_on`, `due_time`, `location`, `notes`, `done_at`. RLS "milik sendiri" seperti tabel lain. Tabel lama tidak berubah.

## Pendekatan
1. Satu tabel `tasks` dengan `kind` (dipilih): daftar, Beranda, dan kalender membaca satu sumber.
2. Dua tabel terpisah: kolomnya hampir sama, setiap tampilan harus menggabungkan dua kueri.
3. Menumpang `class_sessions`: nomor sesi dan penyusunan ulang jadwal akan terganggu.
