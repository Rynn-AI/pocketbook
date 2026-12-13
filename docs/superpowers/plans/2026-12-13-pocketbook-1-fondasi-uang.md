# Pocketbook, Rencana 1: Fondasi + Uang

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Pembaca manusia (pemilik):** kamu tidak perlu mengerti setiap baris. Di Claude Code, cukup bilang: *"Kerjakan rencana docs/superpowers/plans/2026-12-13-pocketbook-1-fondasi-uang.md"*. Langkah yang ditandai **👤 PEMILIK** harus kamu kerjakan sendiri (bikin akun, klik di dashboard). Claude Code akan berhenti dan memandumu di langkah itu.

**Goal:** Aplikasi Pocketbook yang sudah online (Vercel), bisa login, bisa diinstal sebagai aplikasi di Android, dan bagian **Uang**-nya lengkap: dompet dan grup, kategori, catat cepat (pemasukan, pengeluaran, transfer + biaya admin), beranda saldo, riwayat dengan filter, serta ringkasan bulanan.

**Architecture:** Next.js App Router dengan TypeScript. Semua aturan hitungan uang ada di fungsi murni `src/lib/money/*` yang dites dengan Vitest. Akses database lewat Supabase: query di server component, dan perubahan lewat server action. Keamanan data dijaga oleh Row Level Security per `user_id`. Saldo tidak pernah disimpan, selalu dihitung dari saldo awal + transaksi.

**Tech Stack:** Next.js (versi terbaru, App Router, `src/`), TypeScript, Tailwind CSS, shadcn/ui, Supabase (`@supabase/supabase-js`, `@supabase/ssr`, Supabase CLI), Zod, Vitest + Testing Library (jsdom), Vercel.

**Spec:** `docs/superpowers/specs/2026-12-13-pocketbook-design.md`

**Cakupan rencana ini:** §5.1, §5.2, §5.3, §5.6, kerangka PWA dari §4, dan sebagian §5.7 (repo, `.env.example`, migrasi).
**Belum termasuk** (rencana berikutnya, ditulis setelah rencana ini selesai supaya mengikuti kode yang benar-benar ada):
- *Rencana 2, Kuliah:* §5.4.
- *Rencana 3, Pengingat + Portofolio:* §5.5, push service worker, README lengkap + screenshot, skrip data palsu (§5.7).

## Global Constraints

- Nama aplikasi: `Pocketbook` (manifest `name` dan `short_name`), nama repo `pocketbook`. Semua teks di tampilan **berbahasa Indonesia**.
- Uang hanya Rupiah, disimpan sebagai bilangan bulat (`bigint` di Postgres, `number` di TS). Tidak ada desimal, dan `amount` selalu > 0.
- Zona waktu tetap `Asia/Jakarta`. Server Vercel berjalan dalam UTC, jadi **jangan pernah** memakai `new Date().toISOString().slice(0,10)` untuk "hari ini". Gunakan `todayJakarta()`.
- Setiap tabel punya kolom `user_id uuid not null default auth.uid()`, RLS **aktif**, dan policy `user_id = auth.uid()` untuk select, insert, update, dan delete.
- Rahasia hanya ada di `.env.local` (di-gitignore) dan di Vercel. Repo hanya berisi `.env.example`. Service role key **tidak dipakai** di rencana ini.
- Hanya paket gratis: Supabase Free, Vercel Hobby.
- Mobile-first. Layar < 768px memakai bilah bawah, ≥ 768px memakai sidebar.
- Grup dompet default, berurutan: `Cash`, `Bank`, `E-wallet`, `Tabungan`.
- Kategori pengeluaran default, berurutan: `Makan & Minum`, `Transport`, `Kos`, `Kuliah`, `Pulsa & Internet`, `Belanja`, `Hiburan`, `Biaya admin`, `Lainnya`. Kategori `Biaya admin` memakai `system_key = 'admin_fee'`.
- Kategori pemasukan default, berurutan: `Uang saku`, `Kerja`, `Hadiah`, `Lainnya`.
- Transfer **tidak pernah** dihitung sebagai pemasukan atau pengeluaran. Biaya admin transfer adalah pengeluaran biasa yang dihitung.

## Review Focus

1. **Batas tengah malam WIB.** Transaksi yang dicatat pukul 00.30 WIB (17.30 UTC hari sebelumnya) harus tercatat di tanggal WIB, bukan tanggal UTC. Dites di Task 5 (`todayJakarta`).
2. **Format angka yang diketik orang Indonesia.** `15.000`, `Rp 15.000`, dan `2.500.000` harus terbaca benar. `-5000`, `0`, dan `12.5` harus ditolak, bukan disimpan sebagai angka aneh. Dites di Task 5 (`parseRupiahInput`).
3. **Ketuk "Simpan" dua kali di HP** tidak boleh menyimpan dua transaksi. Dites di Task 9 (tombol nonaktif saat menyimpan).
4. **Lebih dari 1000 transaksi.** Supabase hanya mengembalikan maksimal 1000 baris per query, jadi saldo akan salah diam-diam kalau tidak di-paging. Dites di Task 6 (`fetchAllPages`).
5. **Dompet diarsipkan yang masih punya saldo.** Dompet itu harus hilang dari pilihan catat cepat, tetapi uangnya tetap terhitung di total saldo. Dites di Task 6 (`computeTotals`) dan Task 7 (`pickQuickAddDefaults`).

---

## File Structure

```
pocketbook/
├─ .env.example                         # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
├─ vitest.config.ts
├─ vitest.setup.ts
├─ supabase/migrations/<timestamp>_money_schema.sql
├─ public/sw.js                         # service worker minimal (push ditambah di Rencana 3)
├─ public/icons/icon-192.png, icon-512.png, icon-maskable-512.png
├─ src/
│  ├─ middleware.ts                     # sesi Supabase + redirect ke /login
│  ├─ app/
│  │  ├─ manifest.ts                    # manifest PWA
│  │  ├─ layout.tsx                     # root: html lang="id", daftar service worker
│  │  ├─ page.tsx                       # redirect "/" → "/uang"
│  │  ├─ login/page.tsx, login/actions.ts
│  │  └─ (app)/                         # semua halaman yang wajib login
│  │     ├─ layout.tsx                  # BottomNav + Sidebar
│  │     ├─ kuliah/page.tsx             # placeholder "Segera hadir"
│  │     ├─ pengaturan/page.tsx         # email akun + tombol Keluar
│  │     ├─ catat/page.tsx, catat/quick-add-form.tsx
│  │     └─ uang/
│  │        ├─ page.tsx                 # beranda uang
│  │        ├─ riwayat/page.tsx
│  │        ├─ ringkasan/page.tsx
│  │        ├─ dompet/page.tsx          # kelola dompet & grup
│  │        ├─ kategori/page.tsx        # kelola kategori
│  │        └─ transaksi/[id]/page.tsx  # edit/hapus transaksi
│  ├─ components/nav/nav-items.ts, bottom-nav.tsx, sidebar.tsx
│  ├─ components/ui/                    # komponen shadcn
│  └─ lib/
│     ├─ supabase/server.ts, client.ts, middleware.ts
│     ├─ auth/public-paths.ts
│     ├─ dates.ts
│     ├─ fetch-all-pages.ts
│     └─ money/
│        ├─ types.ts
│        ├─ format.ts                   # formatRupiah, parseRupiahInput
│        ├─ balances.ts                 # computeWalletBalances, computeTotals
│        ├─ summary.ts                  # monthlySummary
│        ├─ schemas.ts                  # Zod: input transaksi, dompet, grup, kategori
│        ├─ build-rows.ts               # buildTransactionRows
│        ├─ quick-add-defaults.ts       # pickQuickAddDefaults
│        ├─ queries.ts                  # server-only: baca data
│        └─ actions.ts                  # 'use server': ubah data
└─ tests/ (mirroring src/lib dan komponen)
```

---

### Task 0: 👤 PEMILIK: Siapkan laptop dan akun

Tidak ada kode di task ini. Claude Code memandu, pemilik yang mengerjakan.

- [ ] **Step 1: Cek alat di laptop**

Run: `node -v && npm -v && git --version`
Expected: Node `v20` atau lebih baru, dan npm serta git tampil versinya. Kalau belum ada, instal **Node.js LTS** dari nodejs.org dan **Git** dari git-scm.com, lalu buka ulang terminal.

- [ ] **Step 2: Atur identitas git (sekali saja)**

Run: `git config --global user.name "<nama>" && git config --global user.email "<email GitHub>"`

- [ ] **Step 3: Bikin akun**
  - GitHub: akun sudah ada, dan repo `pocketbook` sudah dibuat. Instal GitHub CLI (`gh`), jalankan `gh auth login` supaya laptop bisa push, lalu `gh repo clone <user>/pocketbook` dan buka folder hasil clone itu di Claude Code.
  - Supabase (supabase.com): login pakai GitHub, lalu **New project** bernama `pocketbook`, region **Southeast Asia (Singapore)**. Simpan *database password* di tempat aman (password manager), **jangan** ditempel di chat.
  - Vercel (vercel.com): login pakai GitHub, paket **Hobby**.

- [ ] **Step 4: Ambil kunci Supabase**

Di Supabase, buka **Project Settings → API**, lalu catat *Project URL* dan *anon public key*. Dua nilai ini dipakai di Task 1.
Expected: pemilik bilang ke Claude Code "sudah", tanpa menempelkan password database.

---

### Task 1: Kerangka proyek, tes pertama, repo GitHub

**Files:**
- Create: seluruh scaffold Next.js, `vitest.config.ts`, `vitest.setup.ts`, `.env.example`, `.env.local` (tidak di-commit), `src/lib/money/format.ts`
- Test: `tests/lib/money/format.test.ts`

**Interfaces:**
- Produces: `formatRupiah(amount: number): string`; script `npm test` (vitest run); alias import `@/*` → `src/*`.

- [ ] **Step 1: Scaffold Next.js di folder ini**

Run: `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`
Kalau ditolak karena folder `docs/` sudah ada, pindahkan `docs/` sementara ke luar folder, jalankan ulang, lalu kembalikan `docs/`.

- [ ] **Step 2: Pasang dependensi**

Run: `npm i @supabase/supabase-js @supabase/ssr zod && npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom vite-tsconfig-paths supabase`
Lalu `npx shadcn@latest init` (style default, base color netral). Tambahkan script `"test": "vitest run"` di `package.json`. `vitest.config.ts` memakai environment `jsdom`, plugin react + tsconfig-paths, dan setup file yang mengimpor `@testing-library/jest-dom/vitest`.

- [ ] **Step 3: Tulis tes yang gagal**

```ts
// tests/lib/money/format.test.ts
import { formatRupiah } from '@/lib/money/format';
describe('formatRupiah', () => {
  it('memakai titik ribuan', () => expect(formatRupiah(15000)).toBe('Rp 15.000'));
  it('nol', () => expect(formatRupiah(0)).toBe('Rp 0'));
  it('jutaan', () => expect(formatRupiah(2500000)).toBe('Rp 2.500.000'));
  it('negatif', () => expect(formatRupiah(-25000)).toBe('-Rp 25.000'));
});
```

- [ ] **Step 4: Jalankan, pastikan gagal**

Run: `npm test -- tests/lib/money/format.test.ts`
Expected: FAIL, modul `@/lib/money/format` tidak ditemukan.

- [ ] **Step 5: Implementasikan `formatRupiah(amount: number): string` di `src/lib/money/format.ts`**

Pakai spasi biasa (bukan non-breaking space) setelah `Rp`. Jangan bergantung pada `Intl` currency style, karena itu menambah `,00` dan spasi khusus. Kelompokkan ribuan dengan titik secara manual atau lewat `toLocaleString('id-ID')` pada nilai absolut.

- [ ] **Step 6: Jalankan, pastikan lolos**

Run: `npm test`
Expected: 4 tes PASS.

- [ ] **Step 7: Siapkan env**

`.env.example` berisi dua baris tanpa nilai: `NEXT_PUBLIC_SUPABASE_URL=` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY=`. Pemilik mengisi `.env.local` dengan nilai dari Task 0 Step 4. Pastikan `.env*.local` ada di `.gitignore`.
Run: `git check-ignore .env.local`
Expected: tercetak `.env.local`.

- [ ] **Step 8: Commit dan push**

Repo publik `pocketbook` sudah ada di GitHub (isinya folder `docs/`), dan folder kerja ini adalah hasil clone-nya.
```bash
git add -A && git commit -m "chore: scaffold Pocketbook (Next.js, Tailwind, Vitest, shadcn)"
git push
```
Expected: push berhasil, dan `.env.local` **tidak** ikut ter-upload. Cek di halaman GitHub.

---

### Task 2: Skema database Uang + RLS + data default

**Files:**
- Create: `supabase/migrations/<timestamp>_money_schema.sql` (lewat `npx supabase migration new money_schema`)

**Interfaces:**
- Produces: tabel `wallet_groups`, `wallets`, `categories`, `transactions`, dengan kolom yang persis seperti tipe di Task 5 (`src/lib/money/types.ts`). Juga trigger `on_auth_user_created` yang mengisi grup dan kategori default untuk setiap user baru.

- [ ] **Step 1: Hubungkan CLI ke proyek**

Run: `npx supabase login && npx supabase init && npx supabase link --project-ref <ref>`
`<ref>` adalah bagian subdomain dari Project URL. Password database diketik pemilik langsung di terminal saat diminta.

- [ ] **Step 2: Tulis migrasi**

Tabel:
- `wallet_groups(id uuid pk default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, name text not null check (length(trim(name)) > 0), sort_order int not null default 0, created_at timestamptz not null default now())`
- `wallets(id, user_id, group_id uuid not null references wallet_groups on delete restrict, name text not null, initial_balance bigint not null default 0, color text, icon text, archived boolean not null default false, created_at)`
- `categories(id, user_id, kind text not null check (kind in ('income','expense')), name text not null, sort_order int not null default 0, system_key text, created_at, unique (user_id, system_key))`
- `transactions(id, user_id, kind text not null check (kind in ('income','expense','transfer')), amount bigint not null check (amount > 0), wallet_id uuid not null references wallets on delete restrict, to_wallet_id uuid references wallets on delete restrict, category_id uuid references categories on delete restrict, occurred_on date not null, note text, parent_transfer_id uuid references transactions on delete cascade, created_at timestamptz not null default now())`

Check di `transactions`:
- `(kind = 'transfer') = (to_wallet_id is not null)`
- `to_wallet_id is null or to_wallet_id <> wallet_id`
- `(kind = 'transfer') = (category_id is null)`

Index: `transactions(user_id, occurred_on desc)`.

Untuk setiap tabel: `enable row level security` dan satu policy `for all using (user_id = auth.uid()) with check (user_id = auth.uid())`.

Fungsi `public.seed_user_defaults()` (`security definer`, `set search_path = public`) dipanggil oleh trigger `after insert on auth.users`. Fungsi ini menyisipkan 4 grup, 9 kategori pengeluaran, dan 4 kategori pemasukan persis seperti di Global Constraints (`sort_order` 0..n), dengan `user_id = new.id`. `Biaya admin` diberi `system_key = 'admin_fee'`.

- [ ] **Step 3: Dorong migrasi**

Run: `npx supabase db push`
Expected: migrasi diterapkan tanpa error.

- [ ] **Step 4: Verifikasi RLS aktif**

Di Supabase **SQL Editor**, jalankan:
```sql
select tablename, rowsecurity from pg_tables
where schemaname = 'public'
  and tablename in ('wallet_groups','wallets','categories','transactions');
```
Expected: 4 baris, semuanya `rowsecurity = true`.

- [ ] **Step 5: Generate tipe database**

Run: `npx supabase gen types typescript --linked > src/lib/supabase/database.types.ts`

- [ ] **Step 6: Commit**

```bash
git add supabase src/lib/supabase/database.types.ts
git commit -m "feat(db): skema uang, RLS per user, data default"
```

---

### Task 3: Login, proteksi halaman, akun pemilik

**Files:**
- Create: `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/middleware.ts`, `src/middleware.ts`, `src/lib/auth/public-paths.ts`, `src/app/login/page.tsx`, `src/app/login/actions.ts`
- Test: `tests/lib/auth/public-paths.test.ts`

**Interfaces:**
- Produces: `createClient(): Promise<SupabaseClient<Database>>` (server, di `server.ts`), `createBrowserClient()` (di `client.ts`), `isPublicPath(pathname: string): boolean`, server action `signIn(formData: FormData)` dan `signOut()` di `login/actions.ts`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/lib/auth/public-paths.test.ts
import { isPublicPath } from '@/lib/auth/public-paths';
it.each(['/login', '/manifest.webmanifest', '/sw.js', '/icons/icon-192.png'])('%s publik', p =>
  expect(isPublicPath(p)).toBe(true));
it.each(['/', '/uang', '/catat', '/pengaturan', '/login-palsu'])('%s wajib login', p =>
  expect(isPublicPath(p)).toBe(false));
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npm test -- tests/lib/auth`
Expected: FAIL.

- [ ] **Step 3: Implementasikan `isPublicPath(pathname: string): boolean`**

Cocokkan persis `/login`, `/manifest.webmanifest`, `/sw.js`, dan prefix `/icons/`.

- [ ] **Step 4: Jalankan, pastikan lolos**

Run: `npm test -- tests/lib/auth`
Expected: PASS.

- [ ] **Step 5: Middleware dan klien Supabase**

Ikuti pola resmi `@supabase/ssr` untuk Next.js App Router (refresh sesi di middleware). Kalau tidak ada user dan `!isPublicPath(pathname)`, redirect ke `/login`. Kalau ada user dan pathname `/login`, redirect ke `/uang`. `matcher` mengecualikan `_next/static`, `_next/image`, dan `favicon.ico`.

- [ ] **Step 6: Halaman login**

Login memakai **email + password** (bukan magic link, karena link email terbuka di browser, bukan di aplikasi PWA yang terinstal). Teks: judul "Masuk ke Pocketbook", label "Email" dan "Kata sandi", tombol "Masuk". Kalau gagal, tampilkan "Email atau kata sandi salah." Tidak ada tombol daftar.

- [ ] **Step 7: 👤 PEMILIK: Bikin akun dan tutup pendaftaran**

Di Supabase, buka **Authentication → Users → Add user → Create new user**, isi email dan password, lalu centang *Auto Confirm User*. Setelah itu, di **Authentication → Sign In / Providers**, matikan **Allow new users to sign up**.

- [ ] **Step 8: Verifikasi**

Run: `npm run dev`, lalu buka `http://localhost:3000/uang`.
Expected: diarahkan ke `/login`, dan setelah login berhasil masuk (halaman boleh masih kosong). Di SQL Editor, `select name from wallet_groups order by sort_order;` menghasilkan `Cash, Bank, E-wallet, Tabungan`. Kalau kosong, berarti akun dibuat sebelum migrasi. Hapus user tersebut di dashboard, lalu buat ulang.

- [ ] **Step 9: Commit**

```bash
git add -A && git commit -m "feat(auth): login email+password dan proteksi halaman"
```

---

### Task 4: Kerangka aplikasi (navigasi) + PWA yang bisa diinstal

**Files:**
- Create: `src/components/nav/nav-items.ts`, `bottom-nav.tsx`, `sidebar.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/kuliah/page.tsx`, `src/app/(app)/pengaturan/page.tsx`, `src/app/page.tsx`, `src/app/manifest.ts`, `public/sw.js`, `public/icons/*`
- Modify: `src/app/layout.tsx`
- Test: `tests/components/nav-items.test.ts`

**Interfaces:**
- Produces: `NAV_ITEMS: readonly { href: string; label: string; primary?: boolean }[]`; route group `(app)` yang dipakai semua halaman berikutnya.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
import { NAV_ITEMS } from '@/components/nav/nav-items';
it('urutan menu sesuai spec', () => {
  expect(NAV_ITEMS.map(i => i.label)).toEqual(['Kuliah', 'Uang', 'Catat', 'Pengaturan']);
  expect(NAV_ITEMS.map(i => i.href)).toEqual(['/kuliah', '/uang', '/catat', '/pengaturan']);
  expect(NAV_ITEMS.find(i => i.primary)?.href).toBe('/catat');
});
```

- [ ] **Step 2: Jalankan, pastikan gagal** (`npm test -- tests/components`)

- [ ] **Step 3: Implementasikan `NAV_ITEMS`, `BottomNav`, `Sidebar`, dan layout `(app)`**

`BottomNav` tampil di bawah `md`, dengan item `primary` dirender sebagai tombol bulat "+" yang menonjol (label `Catat` dipakai sebagai `aria-label`). `Sidebar` tampil di `md` ke atas. Item aktif disorot berdasarkan `usePathname()`. `/kuliah` berisi teks "Bagian Kuliah segera hadir." `/pengaturan` menampilkan email akun dan tombol "Keluar" yang memanggil `signOut`. `/` me-redirect ke `/uang`.

- [ ] **Step 4: Manifest dan service worker**

`manifest.ts` berisi: `name: 'Pocketbook'`, `short_name: 'Pocketbook'`, `description: 'Uang saku dan catatan kuliah dalam satu tempat.'`, `start_url: '/'`, `display: 'standalone'`, `lang: 'id'`, warna tema bebas, dan ikon 192, 512, serta 512 maskable. Ikon dibuat sederhana: huruf "P" di atas warna tema, digenerate dengan skrip atau alat apa pun lalu disimpan sebagai PNG. `public/sw.js` berisi handler `install` (`skipWaiting`), `activate` (`clients.claim`), dan `fetch` yang hanya meneruskan request. Root layout memakai `<html lang="id">`, dan sebuah client component mendaftarkan `/sw.js` saat `'serviceWorker' in navigator`.

- [ ] **Step 5: Jalankan tes, pastikan lolos** (`npm test`)

- [ ] **Step 6: Verifikasi manual**

Jalankan `npm run build && npm start`, lalu buka di Chrome laptop, DevTools → Application → Manifest.
Expected: manifest terbaca tanpa error, ikon tampil, service worker berstatus *activated*. Kecilkan jendela di bawah 768px, dan bilah bawah muncul dengan 4 item.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat(shell): navigasi, halaman placeholder, manifest PWA"
```

---

### Task 5: Tipe uang, parsing angka, tanggal WIB

**Files:**
- Create: `src/lib/money/types.ts`, `src/lib/dates.ts`
- Modify: `src/lib/money/format.ts`
- Test: `tests/lib/money/format.test.ts` (tambah), `tests/lib/dates.test.ts`

**Interfaces:**
- Produces:
```ts
// src/lib/money/types.ts
export type TxKind = 'income' | 'expense' | 'transfer';
export type CategoryKind = 'income' | 'expense';
export interface WalletGroupRow { id: string; name: string; sort_order: number }
export interface WalletRow { id: string; group_id: string; name: string; initial_balance: number;
  color: string | null; icon: string | null; archived: boolean }
export interface CategoryRow { id: string; kind: CategoryKind; name: string; sort_order: number;
  system_key: string | null }
export interface TxRow { id: string; kind: TxKind; amount: number; wallet_id: string;
  to_wallet_id: string | null; category_id: string | null; occurred_on: string;
  note: string | null; parent_transfer_id: string | null; created_at: string }
```
- `parseRupiahInput(input: string): number | null`
- `todayJakarta(now?: Date): string` (format `YYYY-MM-DD`)
- `monthKey(date: string): string` (`YYYY-MM`)
- `monthBounds(month: string): { start: string; endExclusive: string }`

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tambahkan di format.test.ts
import { parseRupiahInput } from '@/lib/money/format';
it.each([
  ['15000', 15000], ['15.000', 15000], ['Rp 15.000', 15000], ['rp15.000', 15000],
  ['15,000', 15000], [' 2.500.000 ', 2500000],
])('parse %s', (s, n) => expect(parseRupiahInput(s)).toBe(n));
it.each(['', '0', 'abc', '-5000', '12.5', '1.50.000', '15rb'])('tolak %s', s =>
  expect(parseRupiahInput(s)).toBeNull());

// tests/lib/dates.test.ts
import { todayJakarta, monthKey, monthBounds } from '@/lib/dates';
it('00.30 WIB sudah hari berikutnya', () =>
  expect(todayJakarta(new Date('2026-12-13T17:30:00Z'))).toBe('2026-12-14'));
it('23.59 WIB masih hari yang sama', () =>
  expect(todayJakarta(new Date('2026-12-13T16:59:00Z'))).toBe('2026-12-13'));
it('monthKey', () => expect(monthKey('2026-12-31')).toBe('2026-12'));
it('monthBounds Desember', () =>
  expect(monthBounds('2026-12')).toEqual({ start: '2026-12-01', endExclusive: '2027-01-01' }));
```

- [ ] **Step 2: Jalankan, pastikan gagal** (`npm test`)

- [ ] **Step 3: Implementasikan**

`parseRupiahInput` dimulai dengan trim, lalu buang prefix `rp` (tidak peka huruf besar/kecil) beserta spasinya. Sisanya harus cocok dengan `^\d+$` atau `^\d{1,3}([.,]\d{3})+$`. Setelah itu buang pemisah, ubah ke angka, dan kembalikan `null` kalau hasilnya ≤ 0. `todayJakarta` memakai `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })`.

- [ ] **Step 4: Jalankan, pastikan lolos** (`npm test`)

- [ ] **Step 5: Commit**

```bash
git add src/lib tests/lib && git commit -m "feat(money): tipe, parsing nominal, tanggal WIB"
```

---

### Task 6: Hitung saldo, ringkasan bulanan, ambil semua halaman

**Files:**
- Create: `src/lib/money/balances.ts`, `src/lib/money/summary.ts`, `src/lib/fetch-all-pages.ts`
- Test: `tests/lib/money/balances.test.ts`, `tests/lib/money/summary.test.ts`, `tests/lib/fetch-all-pages.test.ts`

**Interfaces:**
- Consumes: tipe dari Task 5.
- Produces:
```ts
computeWalletBalances(wallets: WalletRow[], txs: TxRow[]): Record<string, number>
computeTotals(groups: WalletGroupRow[], wallets: WalletRow[], balances: Record<string, number>): {
  total: number;
  groups: { id: string; name: string; total: number;
            wallets: { id: string; name: string; balance: number; archived: boolean }[] }[] }
monthlySummary(txs: TxRow[], month: string): {
  income: number; expense: number; byCategory: { categoryId: string; total: number }[] }
fetchAllPages<T>(fetchPage: (from: number, to: number) => Promise<T[]>, pageSize?: number): Promise<T[]>
```

- [ ] **Step 1: Tulis tes yang gagal**

Buat helper `tx(partial)` di file tes untuk membuat `TxRow` dengan default yang masuk akal.
- `computeWalletBalances`: bank dengan saldo awal 100000, pemasukan 50000, pengeluaran 20000 → `bank = 130000`. Transfer 30000 bank → cash, plus baris biaya admin (expense, `parent_transfer_id` terisi) 2500 dari bank → `bank = 67500`, `cash = 30000`. Dompet tanpa transaksi → nilainya sama dengan `initial_balance`.
- `computeTotals`: dompet arsip bersaldo 10000 di grup Bank → tetap ikut di `total` dan di total grup Bank, dan muncul di `wallets` dengan `archived: true`. Dompet arsip bersaldo 0 → **tidak** muncul di `wallets`. Urutan grup mengikuti `sort_order`.
- `monthlySummary('2026-12')`: pemasukan 500000, pengeluaran 15000 + 20000 (kategori berbeda), transfer 100000, biaya admin 2500, dan satu pengeluaran tanggal `2026-11-30` → `income = 500000`, `expense = 37500`, transfer tidak ikut, November tidak ikut. `byCategory` terurut menurun: `[{c2, 20000}, {c1, 15000}, {admin, 2500}]`.
- `fetchAllPages`: sumber berisi 2500 item dengan `pageSize` 1000 → mengembalikan 2500 item, dan `fetchPage` dipanggil dengan `(0,999)`, `(1000,1999)`, `(2000,2999)`. Sumber kosong → `[]` dengan 1 panggilan.

- [ ] **Step 2: Jalankan, pastikan gagal** (`npm test`)

- [ ] **Step 3: Implementasikan keempat fungsi**

`fetchAllPages` berhenti ketika halaman yang kembali berisi kurang dari `pageSize` item. `pageSize` default 1000.

- [ ] **Step 4: Jalankan, pastikan lolos** (`npm test`)

- [ ] **Step 5: Commit**

```bash
git add src/lib tests/lib && git commit -m "feat(money): saldo, total per grup, ringkasan bulanan, paging"
```

---

### Task 7: Validasi input, baris transaksi, default catat cepat

**Files:**
- Create: `src/lib/money/schemas.ts`, `src/lib/money/build-rows.ts`, `src/lib/money/quick-add-defaults.ts`
- Test: `tests/lib/money/schemas.test.ts`, `tests/lib/money/build-rows.test.ts`, `tests/lib/money/quick-add-defaults.test.ts`

**Interfaces:**
- Consumes: tipe dari Task 5.
- Produces:
```ts
// schemas.ts (Zod)
export const transactionInputSchema // discriminatedUnion('kind'):
//  income|expense: { kind, amount: int > 0, walletId: uuid, categoryId: uuid, occurredOn: YYYY-MM-DD, note?: string ≤ 200 }
//  transfer:       { kind, amount, walletId, toWalletId: uuid, occurredOn, note?, fee?: int ≥ 0 }
export type TransactionInput = z.infer<typeof transactionInputSchema>;
export const walletInputSchema   // { name: 1..40, groupId: uuid, initialBalance: int (boleh negatif/0), color?: string }
export const nameInputSchema     // { name: 1..40 setelah trim }  — dipakai grup & kategori

// build-rows.ts
export type TxInsert = Omit<TxRow, 'id' | 'created_at' | 'parent_transfer_id'>;
export function buildTransactionRows(input: TransactionInput, adminFeeCategoryId: string):
  { main: TxInsert; fee: TxInsert | null }

// quick-add-defaults.ts
export function pickQuickAddDefaults(recent: TxRow[], kind: 'income' | 'expense', wallets: WalletRow[]):
  { walletId: string | null; categoryId: string | null }
```

- [ ] **Step 1: Tulis tes yang gagal**

- `transactionInputSchema`:
  - transfer dengan `toWalletId === walletId` ditolak dengan pesan persis `'Dompet asal dan tujuan harus berbeda'`.
  - `amount: 0` ditolak dengan pesan `'Nominal harus lebih dari 0'`.
  - `expense` tanpa `categoryId` ditolak dengan pesan `'Pilih kategori'`.
  - `occurredOn: '13-12-2026'` ditolak.
  - expense yang valid lolos.
- `buildTransactionRows`:
  - expense → `fee === null`, dan `main` membawa `category_id` serta `to_wallet_id: null`.
  - transfer dengan `fee: 2500` → `main.kind === 'transfer'`, `main.category_id === null`. `fee` berisi `{ kind: 'expense', amount: 2500, wallet_id: <asal>, category_id: adminFeeCategoryId, to_wallet_id: null, occurred_on: <sama>, note: 'Biaya admin transfer' }`.
  - transfer dengan `fee: 0` atau tanpa `fee` → `fee === null`.
- `pickQuickAddDefaults`:
  - memilih `wallet_id` dan `category_id` dari transaksi `kind` yang sama dengan `created_at` paling baru.
  - mengabaikan baris biaya admin (`parent_transfer_id !== null`).
  - kalau dompet transaksi terakhir sudah diarsipkan, `walletId` jatuh ke dompet pertama yang tidak diarsipkan.
  - tanpa riwayat → `walletId` = dompet pertama yang tidak diarsipkan, `categoryId: null`.

- [ ] **Step 2: Jalankan, pastikan gagal** (`npm test`)

- [ ] **Step 3: Implementasikan ketiga modul**

Untuk transfer, `note` di `main` diambil dari input. Di semua tempat, `note` kosong dinormalisasi menjadi `null`.

- [ ] **Step 4: Jalankan, pastikan lolos** (`npm test`)

- [ ] **Step 5: Commit**

```bash
git add src/lib tests/lib && git commit -m "feat(money): validasi input, baris transfer+biaya admin, default catat cepat"
```

---

### Task 8: Data layer + kelola dompet, grup, dan kategori

**Files:**
- Create: `src/lib/money/queries.ts`, `src/lib/money/actions.ts`, `src/app/(app)/uang/dompet/page.tsx`, `src/app/(app)/uang/kategori/page.tsx`

**Interfaces:**
- Consumes: `createClient` (Task 3), `fetchAllPages` (Task 6), schemas (Task 7), `database.types.ts` (Task 2).
- Produces:
```ts
// queries.ts  (import 'server-only')
getWalletData(): Promise<{ groups: WalletGroupRow[]; wallets: WalletRow[] }>
getCategories(): Promise<CategoryRow[]>
getAllTransactions(): Promise<TxRow[]>   // pakai fetchAllPages, urut occurred_on desc, created_at desc
getTransactions(f: { month: string; walletId?: string; categoryId?: string }): Promise<TxRow[]>
getTransaction(id: string): Promise<{ main: TxRow; fee: TxRow | null } | null>
getAdminFeeCategoryId(): Promise<string>

// actions.ts  ('use server'); semua mengembalikan ActionResult
export type ActionResult = { ok: true } | { ok: false; error: string };
createTransaction(input: unknown): Promise<ActionResult>
updateTransaction(id: string, input: unknown): Promise<ActionResult>
deleteTransaction(id: string): Promise<ActionResult>
createWallet(input: unknown); updateWallet(id: string, input: unknown); setWalletArchived(id: string, archived: boolean)
createWalletGroup(input: unknown); renameWalletGroup(id: string, input: unknown)
createCategory(kind: CategoryKind, input: unknown); renameCategory(id: string, input: unknown)
```

- [ ] **Step 1: Implementasikan `queries.ts` dan `actions.ts`**

Aturan action:
- Setiap action memvalidasi `input` dengan schema dari Task 7. Error Zod pertama dikembalikan sebagai `error`.
- Error database apa pun dikembalikan sebagai `'Gagal menyimpan, coba lagi.'` (detailnya di-`console.error`).
- Setelah berhasil, jalankan `revalidatePath('/uang', 'layout')`.
- `createTransaction` menyisipkan `main`. Kalau `fee` ada, sisipkan juga dengan `parent_transfer_id = main.id`.
- `updateTransaction` mengganti `main`, menghapus baris fee lama, lalu menyisipkan fee baru kalau ada.
- `deleteTransaction` cukup menghapus `main`. Fee ikut terhapus lewat `on delete cascade`.
- Kategori dengan `system_key` tidak boleh di-rename. Tolak dengan pesan `'Kategori bawaan tidak bisa diubah'`.
- Tidak ada aksi hapus dompet, hanya arsip. Penghapusan grup dan kategori juga tidak ada di v1.

- [ ] **Step 2: Halaman Dompet (`/uang/dompet`)**

Daftar per grup (urut `sort_order`) dengan saldo tiap dompet (dari `computeWalletBalances`). Ada form tambah dompet (nama, grup, saldo awal, warna), edit, dan tombol "Arsipkan"/"Aktifkan". Ada juga form tambah grup dan rename grup. Dompet arsip ditampilkan di bagian "Diarsipkan" yang bisa dilipat.

- [ ] **Step 3: Halaman Kategori (`/uang/kategori`)**

Dua daftar: Pengeluaran dan Pemasukan. Bisa tambah dan rename. `Biaya admin` tampil dengan label "bawaan" dan tanpa tombol rename.

- [ ] **Step 4: Verifikasi manual**

Jalankan `npm run dev`, login, lalu:
1. Tambah dompet "Cash" (grup Cash, saldo awal 50.000) dan "BCA" (grup Bank, 1.000.000).
2. Tambah grup "Kartu", lalu rename jadi "Kartu Mahasiswa".
3. Tambah kategori "Laundry".

Expected: semuanya tampil benar setelah reload. Rename "Biaya admin" tidak tersedia.

- [ ] **Step 5: Jalankan semua tes**

Run: `npm test && npm run lint && npx tsc --noEmit`
Expected: PASS, tanpa error.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(money): data layer, kelola dompet, grup, kategori"
```

---

### Task 9: Catat cepat (`/catat`)

**Files:**
- Create: `src/app/(app)/catat/page.tsx`, `src/app/(app)/catat/quick-add-form.tsx`
- Test: `tests/components/quick-add-form.test.tsx`

**Interfaces:**
- Consumes: `pickQuickAddDefaults`, `parseRupiahInput`, `todayJakarta`, `TransactionInput`, `createTransaction`.
- Produces:
```tsx
export function QuickAddForm(props: {
  wallets: WalletRow[];            // hanya yang tidak diarsipkan
  categories: CategoryRow[];
  defaults: Record<'income' | 'expense', { walletId: string | null; categoryId: string | null }>;
  onSubmit: (input: TransactionInput) => Promise<ActionResult>;
  today: string;                   // dari todayJakarta(), dihitung di server
}): JSX.Element
```

- [ ] **Step 1: Tulis tes yang gagal**

Gunakan Testing Library + user-event, dengan data palsu 2 dompet dan 3 kategori.
- Jenis default adalah `Pengeluaran`. Input nominal punya `inputMode="numeric"` dan langsung fokus (`document.activeElement`).
- Kategori dan dompet dari `defaults.expense` sudah terpilih.
- Ketik `15.000` lalu klik "Simpan" → `onSubmit` dipanggil sekali dengan `{ kind: 'expense', amount: 15000, walletId, categoryId, occurredOn: today }`.
- Selama `onSubmit` belum selesai (promise yang belum resolve), tombol "Simpan" `disabled`, dan klik kedua tidak memanggil `onSubmit` lagi.
- Nominal `abc` → tampil `'Nominal tidak valid'` dan `onSubmit` tidak dipanggil.
- Pilih `Transfer` → muncul pilihan "Ke dompet" dan field "Biaya admin (opsional)". Pilihan kategori hilang.
- Setelah `onSubmit` mengembalikan `{ ok: true }`, nominal dan catatan dikosongkan, muncul teks `'Tersimpan ✓'`, dan fokus kembali ke nominal. Dompet dan kategori tetap.
- Kalau `{ ok: false, error: 'X' }`, tampil `X` dan isi form tetap.

- [ ] **Step 2: Jalankan, pastikan gagal** (`npm test -- tests/components`)

- [ ] **Step 3: Implementasikan `QuickAddForm` dan halaman `/catat`**

Urutan dari atas ke bawah: tab jenis (Pengeluaran / Pemasukan / Transfer), nominal besar, kategori sebagai deretan chip yang bisa diketuk (urut `sort_order`), dompet (select), tanggal (default `today`, bisa diubah), catatan opsional, dan tombol "Simpan". Halaman server mengambil data lewat `getWalletData`, `getCategories`, `getAllTransactions`, lalu memanggil `pickQuickAddDefaults` untuk dua jenis dan meneruskan `createTransaction` sebagai `onSubmit`. Kalau belum ada dompet aktif, tampilkan "Belum ada dompet." beserta tautan ke `/uang/dompet`.

- [ ] **Step 4: Jalankan, pastikan lolos** (`npm test`)

- [ ] **Step 5: Verifikasi manual (ukur 10 detik)**

Jalankan `npm run dev`, buka DevTools mode HP, lalu ke `/catat`. Catat pengeluaran 15.000 Makan & Minum dari Cash, mulai dari halaman terbuka sampai "Tersimpan ✓".
Expected: kurang dari 10 detik. Di `/uang/dompet`, saldo Cash berkurang 15.000.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(money): catat cepat pemasukan, pengeluaran, transfer"
```

---

### Task 10: Beranda Uang, Riwayat, edit/hapus transaksi

**Files:**
- Create: `src/app/(app)/uang/page.tsx`, `src/app/(app)/uang/riwayat/page.tsx`, `src/app/(app)/uang/transaksi/[id]/page.tsx`

**Interfaces:**
- Consumes: `getWalletData`, `getAllTransactions`, `getTransactions`, `getTransaction`, `computeWalletBalances`, `computeTotals`, `monthlySummary`, `QuickAddForm` (dipakai ulang untuk edit, diisi nilai transaksi), `updateTransaction`, `deleteTransaction`.
- Modify: `QuickAddForm` mendapat prop opsional `initial?: TransactionInput` dan `submitLabel?: string`. Tambah tes: dengan `initial`, field terisi sesuai nilai, dan `onSubmit` menerima nilai yang diubah.

- [ ] **Step 1: Tulis tes untuk prop `initial`, jalankan, pastikan gagal, implementasikan, pastikan lolos**

- [ ] **Step 2: Beranda `/uang`**

Berisi: kartu **Total saldo** (`computeTotals.total`), lalu tiap grup dengan totalnya dan daftar dompet beserta saldonya (dompet arsip yang bersaldo ditandai "diarsipkan"). Ada kartu **Pengeluaran bulan ini** (`monthlySummary(..., monthKey(todayJakarta())).expense`) yang menautkan ke `/uang/ringkasan`, 5 transaksi terakhir yang menautkan ke `/uang/riwayat`, serta tautan "Kelola dompet" dan "Kelola kategori".

- [ ] **Step 3: Riwayat `/uang/riwayat`**

Filter lewat query string `?bulan=YYYY-MM&dompet=<id>&kategori=<id>`, dengan default bulan ini. Daftar dikelompokkan per tanggal (judul seperti "Sabtu, 13 Desember 2026", format `id-ID`). Setiap baris menampilkan kategori atau "Transfer A → B", catatan, dan nominal: hijau `+` untuk pemasukan, merah `−` untuk pengeluaran, netral untuk transfer. Baris biaya admin tampil di bawah transfernya. Mengetuk baris membuka `/uang/transaksi/[id]`. Untuk baris biaya admin, yang dibuka adalah transfer induknya.

- [ ] **Step 4: Edit `/uang/transaksi/[id]`**

`QuickAddForm` diisi `initial` dari `getTransaction` (biaya admin → `fee`), dengan label tombol "Simpan perubahan" dan tombol "Hapus" yang meminta konfirmasi lewat dialog shadcn ("Hapus transaksi ini?"). Setelah simpan atau hapus, kembali ke `/uang/riwayat`. Untuk id yang tidak ditemukan, tampilkan `notFound()`.

- [ ] **Step 5: Verifikasi manual**

1. Transfer 200.000 BCA → Cash dengan biaya admin 2.500.
2. Pastikan saldo BCA berkurang 202.500 dan Cash bertambah 200.000.
3. Pastikan "Pengeluaran bulan ini" hanya bertambah 2.500.
4. Edit transfer jadi 100.000 tanpa biaya admin, lalu pastikan saldo terkoreksi.
5. Hapus transfer, lalu pastikan saldo kembali seperti semula.

- [ ] **Step 6: `npm test && npm run lint && npx tsc --noEmit` lolos, lalu commit**

```bash
git add -A && git commit -m "feat(money): beranda saldo, riwayat dengan filter, edit dan hapus"
```

---

### Task 11: Ringkasan bulanan (`/uang/ringkasan`)

**Files:**
- Create: `src/app/(app)/uang/ringkasan/page.tsx`

**Interfaces:**
- Consumes: `getTransactions`, `getCategories`, `monthlySummary`, `monthKey`, `todayJakarta`.

- [ ] **Step 1: Implementasikan halaman**

Query `?bulan=YYYY-MM` (default bulan ini) dengan tombol ‹ › untuk pindah bulan. Tampilkan tiga angka: Pemasukan, Pengeluaran, dan Selisih (pemasukan − pengeluaran). Di bawahnya, daftar pengeluaran per kategori dengan batang horizontal sederhana (lebar = proporsi terhadap kategori terbesar) dan persentase dari total pengeluaran. Setiap kategori menautkan ke `/uang/riwayat?bulan=…&kategori=…`. Kalau tidak ada data, tampilkan "Belum ada transaksi di bulan ini."

- [ ] **Step 2: Verifikasi manual**

Dengan data dari Task 10, pastikan jumlah per kategori sama dengan jumlah manual dari riwayat bulan yang sama, dan transfer tidak muncul.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat(money): ringkasan bulanan per kategori"
```

---

### Task 12: Online di Vercel + instal di HP

**Files:**
- Create: `README.md` (versi awal: nama, tagline, teknologi, cara jalan lokal. Versi lengkap dengan screenshot di Rencana 3)

- [ ] **Step 1: README awal dan push**

Tagline persis: *"Pocketbook: your wallet and your lecture notes, in one place."* Bagian "Menjalankan secara lokal" berisi `npm i`, salin `.env.example` ke `.env.local`, lalu `npm run dev`.
```bash
git add README.md && git commit -m "docs: README awal" && git push
```

- [ ] **Step 2: 👤 PEMILIK: Hubungkan Vercel**

Di Vercel, pilih **Add New → Project → Import** `pocketbook`. Di **Environment Variables**, isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`, lalu klik Deploy.
Expected: deploy hijau dan mendapat URL `https://pocketbook-<x>.vercel.app`.

- [ ] **Step 3: 👤 PEMILIK: Atur URL di Supabase**

Di **Authentication → URL Configuration**, set *Site URL* ke URL Vercel.

- [ ] **Step 4: 👤 PEMILIK: Instal di HP Android**

Buka URL di Chrome HP, lalu pilih menu ⋮ → **Instal aplikasi** (atau "Tambahkan ke layar utama"), dan buka dari ikon Pocketbook.
Expected: aplikasi terbuka tanpa address bar, dan setelah login, bilah bawah tampil.

- [ ] **Step 5: Uji sinkron**

Catat pengeluaran di HP, lalu reload `/uang/riwayat` di laptop.
Expected: transaksi muncul di laptop dengan saldo yang sama.

- [ ] **Step 6: Uji keamanan**

Di jendela incognito laptop, buka `https://<url>/uang`.
Expected: diarahkan ke `/login`. Lalu di halaman GitHub repo, pastikan tidak ada file `.env.local`.

- [ ] **Step 7: Selesai Rencana 1**

Beri tahu pemilik bahwa bagian Uang sudah bisa dipakai sehari-hari. Langkah berikutnya: di Claude Code, jalankan `/superpowers:writing-plans` untuk **Rencana 2: Kuliah** (§5.4 spec), dengan mengikuti pola kode yang sudah ada.
