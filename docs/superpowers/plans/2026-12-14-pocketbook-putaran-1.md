# Putaran 1 Fitur Tambahan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Status bar hijau tua, Total saldo bergulir, kategori Catat menurut jam, dan jajan favorit sekali ketuk.

**Architecture:** Warna lewat `viewport` di `(app)/layout.tsx` dan manifest. `Amount` mendapat mode `roll` (digit odometer, CSS). `pickQuickAddDefaults` menerima waktu sekarang. Fungsi murni `pickFavorites` di `src/lib/money/favorites.ts`; `QuickAddForm` menampilkan tombol favorit dan pembatalan; `createTransaction` mengembalikan `id`.

**Tech Stack:** Next.js 16.5.1 (cacheComponents), React 19.3, Tailwind v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-pocketbook-putaran-1-design.md`

## Global Constraints
- Teks antarmuka berbahasa Indonesia; jangan jalankan prettier pada berkas.
- Zona waktu Asia/Jakarta (`src/lib/dates.ts`); waktu per request di server lewat `await io()` (`src/lib/today.ts`).
- `prefers-reduced-motion: reduce` → tanpa animasi digit.
- Tanpa perubahan skema database.

## Review Focus
- Tombol favorit diketuk dua kali cepat: tersimpan sekali.
- Pindah halaman saat "Batalkan" masih tampil: tidak ada galat atau timer tertinggal.
- Dompet favorit sudah diarsipkan: favorit itu tidak muncul.
- Jam di sekitar tengah malam (23.30 dan 00.20): dihitung berdekatan.
- Total saldo 0, negatif, atau sangat besar: digit tampil benar dan pembaca layar membaca angka lengkap.

---

### Task 1: Status bar hijau tua

**Files:**
- Modify: `src/app/manifest.ts`, `src/app/(app)/layout.tsx`
- Test: `tests/lib/theme-color.test.ts` (baru)

**Interfaces:**
- Produces: `HERO_COLOR = '#107669'` di `src/app/manifest.ts`; `viewport` di `(app)/layout.tsx`.

- [ ] **Step 1: Tes gagal** — `manifest().theme_color === HERO_COLOR`, `manifest().background_color === THEME_COLOR` (krem); `viewport.themeColor` dari `(app)/layout` `=== HERO_COLOR`; viewport tata letak akar tetap `THEME_COLOR`; `globals.css` berisi `--hero-from: #107669`.
- [ ] **Step 2:** `npx vitest run tests/lib/theme-color.test.ts` → FAIL.
- [ ] **Step 3:** Ekspor `HERO_COLOR`; manifest `theme_color: HERO_COLOR`; `export const viewport: Viewport = { themeColor: HERO_COLOR }` di `(app)/layout.tsx`.
- [ ] **Step 4:** Perintah yang sama → PASS; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat: status bar hijau tua di halaman aplikasi`.

### Task 2: Saldo bergulir

**Files:**
- Modify: `src/components/money/amount.tsx`, `src/app/globals.css`, `src/components/home/money-summary.tsx`, `src/app/(app)/uang/page.tsx`
- Test: `tests/components/amount.test.tsx`, `tests/components/home/money-summary.test.tsx`

**Interfaces:**
- Produces: `Amount({ value, className, roll?: boolean })`.

- [ ] **Step 1: Tes gagal** — `roll` pada 1.245.000: elemen `.digit-roll` ber-`--d` `['1','2','4','5','0','0','0']`, tiap jendela digit berisi 0–9; teks pembaca layar tetap `Rp 1.245.000`; `.000` tetap redup; negatif tetap bertanda minus. Tanpa `roll`: tidak ada `.digit-roll`. MoneySummary: Total saldo memakai `.digit-roll`.
- [ ] **Step 2:** `npx vitest run tests/components/amount.test.tsx tests/components/home/money-summary.test.tsx` → FAIL.
- [ ] **Step 3:** Tiap karakter jadi jendela setinggi `1em` (`overflow-hidden`, `leading-[1em]`); digit berisi kolom 0–9 dengan kelas `digit-roll`, `--d` = digitnya, `--i` = urutannya. CSS: `.digit-roll { translate: 0 calc(var(--d) * -1em); animation: digit-roll 900ms cubic-bezier(0.2,0.8,0.2,1) calc(var(--i) * 40ms) both }`, `@keyframes digit-roll { from { translate: 0 0 } }`, mati saat reduced motion. `roll` di Total saldo Beranda dan Uang.
- [ ] **Step 4:** Perintah yang sama → PASS; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat(uang): total saldo bergulir`.

### Task 3: Kategori menurut jam

**Files:**
- Modify: `src/lib/money/quick-add-defaults.ts`, `src/lib/dates.ts`, `src/lib/today.ts`, `src/app/(app)/catat/page.tsx`
- Test: `tests/lib/money/quick-add-defaults.test.ts`

**Interfaces:**
- Produces: `pickQuickAddDefaults(recent, kind, wallets, now?: Date)`; `jakartaMinutes(date: Date): number` (0–1439); `nowForRequest(): Promise<Date>`.

- [ ] **Step 1: Tes gagal** — tiga "makan" sekitar 12.00 WIB pada hari berbeda + "kos" terakhir 20.00, `now` 12.30 → `makan`; hanya satu cocok → kategori terakhir; cocok yang lebih tua dari 30 hari diabaikan; 23.30 dan 00.20 berdekatan; jenis lain dan baris biaya admin tidak dihitung; seri → yang lebih baru; tanpa `now` → perilaku lama. `jakartaMinutes` untuk `2026-12-13T05:30:00Z` → 750.
- [ ] **Step 2:** `npx vitest run tests/lib/money/quick-add-defaults.test.ts` → FAIL.
- [ ] **Step 3:** Hitung per `category_id` dari transaksi sejenis (bukan biaya admin) dengan `created_at` dalam 30 hari sebelum `now` dan selisih menit-dalam-hari melingkar ≤ 60; ambil terbanyak bila ≥ 2. Catat memanggil dengan `await nowForRequest()`.
- [ ] **Step 4:** Perintah yang sama → PASS; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat(catat): kategori menurut jam`.

### Task 4: Jajan favorit sekali ketuk

**Files:**
- Create: `src/lib/money/favorites.ts`
- Modify: `src/lib/money/format.ts`, `src/lib/money/actions.ts`, `src/app/(app)/catat/quick-add-form.tsx`, `src/app/(app)/catat/page.tsx`, `docs/superpowers/specs/2026-12-13-pocketbook-design.md` (§5.3 satu baris)
- Test: `tests/lib/money/favorites.test.ts` (baru), `tests/lib/money/format.test.ts`, `tests/components/quick-add-form.test.tsx`

**Interfaces:**
- Produces: `Favorite = { key: string; amount: number; walletId: string; categoryId: string; note: string | null; count: number }`; `pickFavorites(txs: TxRow[], today: string, wallets: WalletRow[], limit = 4): Favorite[]`; `formatShortRupiah(n: number): string`; `createTransaction` → `{ ok: true; id: string } | { ok: false; error: string }`; `QuickAddForm` props `favorites?: Favorite[]`, `onUndo?: (id: string) => Promise<ActionResult>`.

- [ ] **Step 1: Tes gagal** — `pickFavorites`: kelompok ≥ 3 kali dalam 60 hari terakhir (hari ini termasuk), catatan dibandingkan tanpa beda huruf besar/spasi, urut terbanyak lalu terbaru, maksimal 4, abaikan pemasukan/transfer/biaya admin/dompet diarsipkan/lebih tua dari 60 hari. `formatShortRupiah`: 15000 → `15rb`, 1500 → `1,5rb`, 2500000 → `2,5jt`, 1250000 → `1,25jt`, 500 → `500`. Form: tombol `Kopi · 15rb · Cash` (tanpa catatan → nama kategori); ketuk → `onSubmit` sekali dengan `{ kind: 'expense', amount, walletId, categoryId, occurredOn: today, note }` walau diketuk dua kali; lalu `Batalkan` → `onUndo(id)` dan teks `Dibatalkan`; `Batalkan` hilang setelah 6 detik; tidak tampil di tab Pemasukan atau mode ubah.
- [ ] **Step 2:** `npx vitest run tests/lib/money/favorites.test.ts tests/lib/money/format.test.ts tests/components/quick-add-form.test.tsx` → FAIL.
- [ ] **Step 3:** Implementasi; Catat menghitung `pickFavorites(txs, today, active)` dan meneruskan `deleteTransaction` sebagai `onUndo`.
- [ ] **Step 4:** Perintah yang sama → PASS; `npm test` → semua lolos; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat(catat): jajan favorit sekali ketuk`.

## Verifikasi akhir
- `npm test` → semua lolos; `npm run lint` → 0; `npx next typegen && npx tsc --noEmit` → 0; `npx next build` → 0.
- Pane 375px: meta `theme-color` hijau tua di Beranda dan krem di /login; Total saldo bergulir di Beranda dan Uang; Catat menampilkan kategori terpilih dan (bila ada riwayat) tombol favorit.
