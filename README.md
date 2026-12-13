<img src="public/icons/logo.svg" alt="Logo Pocketbook" width="96" />

# Pocketbook

*Pocketbook: your wallet and your lecture notes, in one place.*

Aplikasi pribadi untuk mencatat uang saku dan (segera) catatan kuliah. Bisa dibuka di laptop dan diinstal sebagai aplikasi (PWA) di HP Android, dengan data yang selalu sinkron. Tampilan berbahasa Indonesia.

## Fitur (Rencana 1: Uang)

- **Dompet dan grup** (Cash, Bank, E-wallet, Tabungan). Saldo tidak disimpan, tetapi selalu dihitung dari saldo awal ditambah transaksi.
- **Catat cepat**: pemasukan, pengeluaran, dan transfer antardompet dengan biaya admin opsional. Dompet dan kategori terakhir sudah terpilih otomatis.
- **Beranda saldo**: total saldo, saldo per grup dan per dompet, serta pengeluaran bulan ini.
- **Riwayat** per tanggal, dengan filter bulan, dompet, dan kategori. Semua transaksi bisa diedit dan dihapus.
- **Ringkasan bulanan**: pemasukan, pengeluaran, selisih, dan pengeluaran per kategori. Transfer tidak pernah dihitung sebagai pemasukan atau pengeluaran.

## Teknologi

- [Next.js](https://nextjs.org) (App Router, TypeScript) + Tailwind CSS + [shadcn/ui](https://ui.shadcn.com)
- [Supabase](https://supabase.com): Postgres, Auth, dan Row Level Security per pengguna
- [Zod](https://zod.dev) untuk validasi input, [Vitest](https://vitest.dev) + Testing Library untuk tes
- Hosting di [Vercel](https://vercel.com)

Semua aturan hitungan uang ada di fungsi murni `src/lib/money/*` dan dites. Zona waktu aplikasi selalu `Asia/Jakarta`.

## Menjalankan secara lokal

Butuh Node.js 20 atau lebih baru, dan sebuah proyek Supabase (paket gratis sudah cukup).

```bash
npm i
cp .env.example .env.local   # lalu isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Buka http://localhost:3000.

Skema database ada di `supabase/migrations/`. Terapkan ke proyek Supabase dengan:

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push
```

## Perintah lain

```bash
npm test            # tes (Vitest)
npm run lint        # ESLint
npx tsc --noEmit    # cek tipe (jalankan `npx next typegen` dulu kalau tipe rute belum ada)
npm run build       # build produksi
```
