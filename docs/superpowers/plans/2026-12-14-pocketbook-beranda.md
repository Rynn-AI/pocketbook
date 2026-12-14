# Beranda Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halaman Beranda di `/` yang menyapa pemilik dan meringkas Kuliah (hari ini/besok) dan Uang (saldo, bulan ini, 3 transaksi terakhir), plus menu lima item.

**Architecture:** Fungsi murni baru (jam Jakarta, sapaan, pilih hari kuliah, transaksi terakhir) dites unit. Dua komponen ringkasan presentasional (tanpa fetch) dites dengan Testing Library. Halaman `src/app/(app)/page.tsx` mengambil data lewat query yang sudah ada dan merangkainya. Nama panggilan disimpan di `user_metadata.nickname` akun Supabase, jadi tidak ada migrasi.

**Tech Stack:** Next.js 16.5 App Router (cacheComponents), React 19, Supabase (`@supabase/ssr`), Zod 4, Vitest + Testing Library + user-event, Tailwind, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-14-pocketbook-beranda-design.md` (melengkapi `docs/superpowers/specs/2026-12-13-pocketbook-design.md`)

## Global Constraints

- Semua teks UI berbahasa Indonesia. Jam ditulis `09.00`, rentang `09.00–10.40`, uang `Rp 1.250.000` (`formatRupiah`).
- Zona waktu selalu `Asia/Jakarta`; server berjalan dalam UTC. Jangan memakai `new Date()` mentah untuk tanggal/jam.
- cacheComponents: isi async halaman berada di dalam `<Suspense fallback={<PageSkeleton />}>`. Waktu sekarang dibaca setelah `await io()` (lewat `src/lib/today.ts`).
- Sapaan: pagi 04.00–10.59, siang 11.00–14.59, sore 15.00–17.59, malam 18.00–03.59. Tanpa nama → `Selamat pagi!`; dengan nama → `Selamat pagi, Rina`.
- Nama panggilan maksimal 30 karakter; kosong/spasi saja berarti belum diisi.
- Menu: Beranda · Kuliah · + · Uang · Pengaturan (bilah bawah HP dan sidebar).
- Angka di Beranda dihitung dengan fungsi yang sama dengan halaman Uang/Kuliah. Transfer tidak dihitung sebagai pemasukan/pengeluaran.
- Tidak ada perubahan database. Gaya visual mengikuti kelas yang sudah ada (`surface`, `deal-in`, `SectionHeading`, `text-primary-ink`).
- Sebelum `npx tsc --noEmit`, jalankan `npx next typegen`.

## Review Focus

- Batas hari di Jakarta saat server UTC: pukul 00.30 WIB (17.30 UTC hari sebelumnya) → `Selamat malam` dan tanggal WIB. Dites di Task 1.
- Nama panggilan berisi spasi saja, lebih dari 30 karakter, atau `user_metadata.nickname` bukan string (diubah dari dashboard) → dianggap belum diisi atau ditolak dengan pesan, tidak pernah error halaman. Dites di Task 2.
- Hari ini hanya berisi sesi yang batal → tetap menampilkan hari ini dengan tanda batal, tidak melompat ke besok. Dites di Task 4.
- Biaya admin transfer (baris anak `parent_transfer_id`) tidak muncul sebagai transaksi terakhir, dan daftar dibatasi 3. Dites di Task 3.
- Belum ada dompet atau belum ada semester → kartu ajakan, bukan angka nol yang menyesatkan atau error. Dites di Task 3 dan 4.

---

### Task 1: Jam Jakarta, sapaan, dan tanggal panjang

**Files:**
- Modify: `src/lib/dates.ts`, `src/lib/today.ts`
- Create: `src/lib/greeting.ts`
- Test: `tests/lib/dates.test.ts` (tambah), `tests/lib/greeting.test.ts`

**Interfaces:**
- Produces: `jakartaHour(now: Date): number` (0–23, `dates.ts`); `jakartaHourNow(): Promise<number>` (`today.ts`, `await io()` dulu); `greeting(hour: number, nickname: string | null): string`; `formatLongDate(date: string): string` (`greeting.ts`).

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/lib/dates.test.ts (tambah)
describe('jakartaHour', () => {
  it('07.30 WIB', () => expect(jakartaHour(new Date('2026-12-14T00:30:00Z'))).toBe(7));
  it('00.30 WIB = 17.30 UTC hari sebelumnya', () => expect(jakartaHour(new Date('2026-12-13T17:30:00Z'))).toBe(0));
  it('23.59 WIB', () => expect(jakartaHour(new Date('2026-12-14T16:59:00Z'))).toBe(23));
});

// tests/lib/greeting.test.ts
it.each([
  [4, 'Selamat pagi!'], [10, 'Selamat pagi!'], [11, 'Selamat siang!'], [14, 'Selamat siang!'],
  [15, 'Selamat sore!'], [17, 'Selamat sore!'], [18, 'Selamat malam!'], [0, 'Selamat malam!'], [3, 'Selamat malam!'],
])('jam %i → %s', (hour, text) => expect(greeting(hour, null)).toBe(text));
it('dengan nama', () => expect(greeting(8, 'Rina')).toBe('Selamat pagi, Rina'));
it('tanggal panjang', () => expect(formatLongDate('2026-12-14')).toBe('Senin, 14 Desember'));
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npx vitest run tests/lib/dates.test.ts tests/lib/greeting.test.ts`
Expected: FAIL (`jakartaHour`/`greeting`/`formatLongDate` belum ada).

- [ ] **Step 3: Implementasi**

`jakartaHour`: `Intl.DateTimeFormat('en-GB', { timeZone: APP_TIME_ZONE, hour: 'numeric', hourCycle: 'h23' })` (hindari `24`). `jakartaHourNow`: `await io(); return jakartaHour(new Date());`. `formatLongDate`: `Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })` pada `${date}T00:00:00Z`, seperti `formatSessionDate` di `src/lib/kuliah/time.ts`.

- [ ] **Step 4: Jalankan, pastikan lolos**

Run: `npx vitest run tests/lib/dates.test.ts tests/lib/greeting.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit** — `feat(beranda): jam Jakarta, sapaan, tanggal panjang`

### Task 2: Nama panggilan di Pengaturan

**Files:**
- Create: `src/lib/profile/nickname.ts`, `src/lib/profile/queries.ts` (`import 'server-only'`), `src/lib/profile/actions.ts` (`'use server'`), `src/app/(app)/pengaturan/nickname-form.tsx` (`'use client'`)
- Modify: `src/app/(app)/pengaturan/page.tsx`
- Test: `tests/lib/profile/nickname.test.ts`, `tests/components/nickname-form.test.tsx`

**Interfaces:**
- Produces: `NICKNAME_MAX = 30`; `nicknameSchema` (Zod: string → trim → `null` kalau kosong, maks 30 dengan pesan `Nama panggilan maksimal 30 karakter.`); `nicknameFrom(metadata: unknown): string | null`; `getAccount(): Promise<{ email: string | null; nickname: string | null }>` (via `supabase.auth.getUser()`); `updateNickname(input: { nickname: string }): Promise<ActionResult>`; `NicknameForm({ nickname }: { nickname: string | null })`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/lib/profile/nickname.test.ts
it('trim', () => expect(nicknameSchema.parse('  Rina  ')).toBe('Rina'));
it('spasi saja → null', () => expect(nicknameSchema.parse('   ')).toBeNull());
it('31 karakter ditolak', () => {
  const r = nicknameSchema.safeParse('a'.repeat(31));
  expect(r.success).toBe(false);
  expect(r.error?.issues[0].message).toBe('Nama panggilan maksimal 30 karakter.');
});
it('dari metadata', () => {
  expect(nicknameFrom({ nickname: ' Rina ' })).toBe('Rina');
  expect(nicknameFrom({ nickname: 42 })).toBeNull();
  expect(nicknameFrom({ nickname: '  ' })).toBeNull();
  expect(nicknameFrom(null)).toBeNull();
});

// tests/components/nickname-form.test.tsx — vi.mock('@/lib/profile/actions') seperti tests/components/kuliah/add-forms.test.tsx
it('menyimpan nama dan menampilkan "Tersimpan."', async () => {
  // render <NicknameForm nickname={null} />, ketik 'Rina' di label 'Nama panggilan', klik 'Simpan'
  expect(updateNickname).toHaveBeenCalledWith({ nickname: 'Rina' });
  expect(await screen.findByRole('status')).toHaveTextContent('Tersimpan.');
});
it('menampilkan pesan error dari server', async () => {
  // updateNickname → { ok: false, error: 'Nama panggilan maksimal 30 karakter.' }
  expect(await screen.findByText('Nama panggilan maksimal 30 karakter.')).toBeInTheDocument();
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npx vitest run tests/lib/profile tests/components/nickname-form.test.tsx`
Expected: FAIL (modul belum ada).

- [ ] **Step 3: Implementasi**

`updateNickname` memvalidasi dengan `nicknameSchema` (gagal → `{ ok: false, error: <pesan pertama> }`), lalu `supabase.auth.updateUser({ data: { nickname } })` (null menghapus nama), lalu `revalidatePath('/')` dan `revalidatePath('/pengaturan')`. Tidak ada sesi login → `{ ok: false, error: 'Sesi berakhir. Silakan masuk lagi.' }` (teks sama dengan `SESSION_EXPIRED` di `src/lib/money/actions.ts`). `NicknameForm`: satu `Input` berlabel `Nama panggilan` (`maxLength={30}`, placeholder `Belum diisi`), tombol `Simpan`, `useAction`, status `Tersimpan.` setelah berhasil. Di Pengaturan, form ini masuk ke bagian Akun di bawah baris email. Pengaturan memakai `getAccount()` untuk email menggantikan `getUser()` langsung.

- [ ] **Step 4: Jalankan, pastikan lolos**

Run: `npx vitest run tests/lib/profile tests/components/nickname-form.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit** — `feat(pengaturan): nama panggilan`

### Task 3: Ringkasan Uang

**Files:**
- Modify: `src/lib/money/summary.ts`, `src/app/(app)/uang/page.tsx`
- Create: `src/components/home/money-summary.tsx`
- Test: `tests/lib/money/summary.test.ts` (tambah), `tests/components/home/money-summary.test.tsx`

**Interfaces:**
- Consumes: `computeTotals`, `computeWalletBalances`, `monthlySummary`, `lookupsFrom`/`TxLookups`, `TxItem`, `Amount`, `SectionHeading` (sudah ada).
- Produces: `recentTransactions(txs: TxRow[], limit: number): TxRow[]` (input sudah terurut terbaru dulu dari `getAllTransactions`; buang `parent_transfer_id !== null`, ambil `limit` pertama); `MoneySummary(props: { hasWallets: boolean; total: number; income: number; expense: number; recent: TxRow[]; lookups: TxLookups })`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/lib/money/summary.test.ts (tambah, pakai tx() dari ./helpers)
it('recentTransactions membuang baris biaya admin dan membatasi jumlah', () => {
  const list = [tx({ id: 'a' }), tx({ id: 'fee', parent_transfer_id: 'a' }), tx({ id: 'b' }), tx({ id: 'c' }), tx({ id: 'd' })];
  expect(recentTransactions(list, 3).map((t) => t.id)).toEqual(['a', 'b', 'c']);
});

// tests/components/home/money-summary.test.tsx
it('menampilkan saldo, bulan ini, transaksi terakhir, dan tautan ke Uang', () => {
  // total 1250000, income 1000000, expense 430000, recent 3 tx dengan note berbeda
  expect(screen.getByText('Rp 1.250.000')).toBeInTheDocument(); // teks sr-only dari Amount
  expect(screen.getByText('Rp 430.000')).toBeInTheDocument();
  expect(screen.getByText('Rp 1.000.000')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Lihat semua/ })).toHaveAttribute('href', '/uang');
});
it('belum ada dompet → ajakan menambah dompet', () => {
  // hasWallets false
  expect(screen.getByRole('link', { name: /Belum ada dompet/ })).toHaveAttribute('href', '/uang/dompet');
  expect(screen.queryByText('Total saldo')).toBeNull();
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npx vitest run tests/lib/money/summary.test.ts tests/components/home/money-summary.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi**

Tambahkan `recentTransactions`, lalu ganti filter manual di halaman Uang dengan `recentTransactions(txs, 5)`. `MoneySummary` memakai `<SectionHeading id="uang-heading" title="Uang" link={{ href: '/uang', label: 'Lihat semua' }} />`, label `Total saldo` + `Amount`, dua baris "Keluar bulan ini"/"Masuk bulan ini" dengan titik `bg-expense`/`bg-income` (seperti pill di halaman Uang, tautan ke `/uang/ringkasan`), lalu `<ul className="surface p-1.5">` berisi `TxItem`. Tanpa transaksi → teks `Belum ada transaksi.` Kartu ajakan saat `hasWallets` false meniru kartu "Belum ada dompet" di halaman Uang.

- [ ] **Step 4: Jalankan, pastikan lolos** (perintah sama) — Expected: PASS.

- [ ] **Step 5: Commit** — `feat(beranda): ringkasan uang`

### Task 4: Ringkasan Kuliah

**Files:**
- Modify: `src/lib/kuliah/sessions.ts`
- Create: `src/components/home/kuliah-summary.tsx`
- Test: `tests/lib/kuliah/sessions.test.ts` (tambah), `tests/components/home/kuliah-summary.test.tsx`

**Interfaces:**
- Consumes: `todayAndTomorrow` (`sessions.ts`), `SessionCard`, `SessionWithCourse` (`queries.ts`).
- Produces: `homeDay<T>(days: { today: T[]; tomorrow: T[] }): { which: 'today' | 'tomorrow'; sessions: T[] } | null`; `KuliahSummary(props: { hasSemester: boolean; day: { which: 'today' | 'tomorrow'; sessions: SessionWithCourse[] } | null })`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/lib/kuliah/sessions.test.ts (tambah)
describe('homeDay', () => {
  it('hari ini ada → hari ini', () => expect(homeDay({ today: ['a'], tomorrow: ['b'] })).toEqual({ which: 'today', sessions: ['a'] }));
  it('hari ini kosong → besok', () => expect(homeDay({ today: [], tomorrow: ['b'] })).toEqual({ which: 'tomorrow', sessions: ['b'] }));
  it('keduanya kosong → null', () => expect(homeDay({ today: [], tomorrow: [] })).toBeNull());
  it('hari ini hanya sesi batal → tetap hari ini', () => {
    const batal = { status: 'cancelled' };
    expect(homeDay({ today: [batal], tomorrow: [{ status: 'scheduled' }] })?.which).toBe('today');
  });
});

// tests/components/home/kuliah-summary.test.tsx (fixture sesi seperti tests/components/kuliah/session-card.test.tsx + course)
it('hari ini', () => { /* day.which 'today' */ expect(screen.getByRole('heading', { name: 'Kuliah hari ini' })).toBeInTheDocument(); expect(screen.getByRole('link', { name: /Algoritma/ })).toBeInTheDocument(); });
it('besok', () => { /* day.which 'tomorrow' */ expect(screen.getByRole('heading', { name: 'Kuliah besok' })).toBeInTheDocument(); });
it('kosong', () => { /* hasSemester true, day null */ expect(screen.getByText('Tidak ada kuliah hari ini dan besok.')).toBeInTheDocument(); });
it('belum ada semester', () => {
  // hasSemester false
  expect(screen.getByRole('link', { name: /Buat semester dulu/ })).toHaveAttribute('href', '/kuliah/semester');
});
it('Lihat semua ke /kuliah', () => expect(screen.getByRole('link', { name: /Lihat semua/ })).toHaveAttribute('href', '/kuliah'));
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npx vitest run tests/lib/kuliah/sessions.test.ts tests/components/home/kuliah-summary.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi**

`KuliahSummary` memakai `SectionHeading` (`id="kuliah-heading"`, judul `Kuliah hari ini` / `Kuliah besok` / `Kuliah` saat kosong atau belum ada semester, tautan `Lihat semua` → `/kuliah`) dan `<ul className="space-y-2">` berisi `SessionCard`. Kartu "Buat semester dulu" meniru kartu yang sama di `src/app/(app)/kuliah/page.tsx`.

- [ ] **Step 4: Jalankan, pastikan lolos** (perintah sama) — Expected: PASS.

- [ ] **Step 5: Commit** — `feat(beranda): ringkasan kuliah`

### Task 5: Halaman Beranda dan menu lima item

**Files:**
- Delete: `src/app/page.tsx` (redirect ke `/uang`; bentrok dengan halaman baru di `/`)
- Create: `src/app/(app)/page.tsx`
- Modify: `src/components/nav/nav-items.ts`, `src/components/nav/nav-icon.tsx`, `src/components/nav/bottom-nav.tsx`, `src/lib/supabase/middleware.ts`, `src/app/login/actions.ts`, `docs/superpowers/specs/2026-12-13-pocketbook-design.md` (§5.6)
- Test: `tests/components/nav-items.test.ts`, `tests/lib/auth/sign-in.test.ts`

**Interfaces:**
- Consumes: semua yang diproduksi Task 1–4; `getActiveSemester`, `getSessionsInRange`, `getWalletData`, `getAllTransactions`, `getCategories`, `todayJakartaNow`, `addDays`, `monthKey`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tests/components/nav-items.test.ts (ganti isi tes urutan)
it('urutan menu sesuai spec', () => {
  expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Beranda', 'Kuliah', 'Catat', 'Uang', 'Pengaturan']);
  expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/', '/kuliah', '/catat', '/uang', '/pengaturan']);
  expect(NAV_ITEMS.find((i) => i.primary)?.href).toBe('/catat');
});
it('Beranda hanya aktif di /', () => {
  expect(isActive('/', '/')).toBe(true);
  expect(isActive('/kuliah', '/')).toBe(false);
});

// tests/lib/auth/sign-in.test.ts — vi.mock('@/lib/supabase/server') (signInWithPassword → { error: null })
// dan vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
it('login berhasil → Beranda', async () => {
  const fd = new FormData(); fd.set('email', 'a@b.c'); fd.set('password', 'x');
  await signIn(fd);
  expect(redirect).toHaveBeenCalledWith('/');
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `npx vitest run tests/components/nav-items.test.ts tests/lib/auth/sign-in.test.ts`
Expected: FAIL (urutan lama; redirect ke `/uang`).

- [ ] **Step 3: Implementasi**

- Menu: `{ href: '/', label: 'Beranda' }` di urutan di atas. Ikon `House` (lucide) untuk `/`. Bilah bawah `grid-cols-5`.
- `signIn` dan middleware (pengguna login membuka `/login`) mengarah ke `/`.
- Halaman `src/app/(app)/page.tsx`:
  - `metadata.title` `Beranda · Pocketbook`.
  - `Suspense` → `HomeContent` async.
  - Gelombang 1 (`Promise.all`): `getAccount`, `todayJakartaNow`, `jakartaHourNow`, `getActiveSemester`, `getWalletData`, `getAllTransactions`, `getCategories`.
  - Gelombang 2, hanya kalau ada semester aktif: `getSessionsInRange(today, addDays(today, 1))` → `todayAndTomorrow` → `homeDay`.
  - Uang: `computeTotals(groups, wallets, computeWalletBalances(wallets, txs)).total`, `monthlySummary(txs, monthKey(today))`, `recentTransactions(txs, 3)`, `lookupsFrom(wallets, categories)`, `hasWallets = wallets.length > 0`.
  - Susunan: header (`<h1>` sapaan + `<p className="text-muted-foreground">` tanggal panjang, kelas `deal-in`), lalu `KuliahSummary`, lalu `MoneySummary`, dalam `space-y-9`.
- Spec utama §5.6: ganti baris menu menjadi `**Beranda** · **Kuliah** · **+** (catat cepat) · **Uang** · **Pengaturan**` dan tambahkan rujukan ke desain Beranda.

- [ ] **Step 4: Jalankan, pastikan lolos**

Run: `npx vitest run tests/components/nav-items.test.ts tests/lib/auth/sign-in.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit** — `feat(beranda): halaman beranda di /, menu lima item`

## Verifikasi akhir

- [ ] `npm test` — Expected: semua lolos (225 + tes baru).
- [ ] `npm run lint` — Expected: exit 0.
- [ ] `npx next typegen && npx tsc --noEmit` — Expected: exit 0.
- [ ] `npx next build` — Expected: exit 0, rute `/` tercantum (◐), tidak ada error `Route "/" ... uncached data`.
- [ ] 👤 Pemilik login di pane browser: buka `localhost:3000/` → sapaan sesuai jam, tanggal hari ini, kartu Kuliah dan Uang. Buka `/login` saat sudah login → pindah ke `/`. Isi nama panggilan di Pengaturan → sapaan di Beranda memakai nama itu. Cek bilah bawah di lebar 375px: lima menu muat dan tombol + di tengah.
