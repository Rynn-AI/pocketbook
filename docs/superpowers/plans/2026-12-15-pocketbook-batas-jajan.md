# Batas Jajan Bulanan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batas jajan bulanan yang diatur di Pengaturan dan tampil sebagai batang sisa di Beranda.

**Architecture:** Fungsi murni di `src/lib/money/snack-limit.ts` (baca metadata, nilai awal, hitungan bulan ini). Disimpan di `user_metadata.snack_limit` lewat server action di `src/lib/profile/actions.ts`, dibaca lewat `getAccount()`. `SnackLimitForm` di Pengaturan, `SnackMeter` di dalam `MoneySummary`.

**Tech Stack:** Next.js 16.5.1 (cacheComponents), React 19.3, Supabase Auth, zod, Tailwind v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-15-pocketbook-batas-jajan-design.md`

## Global Constraints
- Teks antarmuka berbahasa Indonesia; jangan jalankan prettier pada berkas.
- Zona waktu Asia/Jakarta; `today` datang dari `todayJakartaNow()`.
- Tanpa perubahan skema database dan tanpa pustaka baru.
- Nama panggilan di `user_metadata` tidak boleh hilang saat batas disimpan.
- `docs/superpowers/specs/2026-12-13-pocketbook-design.md` memakai CRLF; pertahankan.

## Review Focus
- Metadata rusak atau dari versi lain (`amount` berupa teks, `excluded` bukan larik): dianggap belum diatur, Beranda dan Pengaturan tetap terbuka.
- Pengeluaran tepat sama dengan batas: "sisa Rp 0", bukan "Lewat".
- Kategori baru dibuat setelah batas disimpan: ikut dihitung dan tampil tercentang.
- Kategori yang dikecualikan sudah dihapus: tidak mengganggu hitungan, dan hilang dari data pada simpan berikutnya.
- Hari terakhir bulan dan bulan Februari: jumlah hari tersisa benar, tidak ada pembagian dengan nol.

---

### Task 1: Hitungan batas jajan

**Files:**
- Create: `src/lib/money/snack-limit.ts`
- Test: `tests/lib/money/snack-limit.test.ts`

**Interfaces:**
- Produces:
  - `interface SnackLimit { amount: number | null; excluded: string[] }`
  - `snackLimitSchema` (zod): `amount` bilangan bulat > 0 atau null; `excluded` larik uuid, maksimal 100.
  - `snackLimitFrom(metadata: unknown): SnackLimit | null`
  - `defaultExcluded(categories: CategoryRow[]): string[]`
  - `interface SnackProgress { limit: number; spent: number; remaining: number; ratio: number; state: 'ok' | 'warn' | 'over'; perDay: number | null }`
  - `snackProgress(limit: SnackLimit | null, txs: TxRow[], today: string): SnackProgress | null`

- [ ] **Step 1: Tes gagal**
  - `snackProgress`: batas 800.000, terpakai 480.000, 2026-12-15 → remaining 320.000, ratio 0,6, `ok`, perDay 18.000 (17 hari).
  - Tidak dihitung: pemasukan, transfer, kategori dikecualikan, bulan lain. Kategori tak dikenal (baru) dihitung.
  - 640.000 → `warn`; 800.000 → `warn`, remaining 0, perDay null; 840.000 → `over`, remaining −40.000, perDay null.
  - 2026-12-31 → perDay null; 2028-02-28 (kabisat) membagi 2; sisa 10.000 di 17 hari → perDay null.
  - limit null atau `amount` null → null.
  - `snackLimitFrom`: bentuk benar; `undefined`, teks, `amount: '800000'`, `amount: -1`, `excluded: 'x'` → null.
  - `defaultExcluded`: id Kos, Kuliah (tanpa beda huruf besar) dan `system_key` `admin_fee`; kategori pemasukan tidak ikut.
- [ ] **Step 2:** `npx vitest run tests/lib/money/snack-limit.test.ts` → FAIL.
- [ ] **Step 3:** Implementasi. Hari tersisa = selisih hari `today` ke `monthBounds(...).endExclusive`. `warn` bila terpakai ≥ 80% batas, `over` bila terpakai > batas.
- [ ] **Step 4:** Perintah yang sama → PASS; eslint berkas itu → 0.
- [ ] **Step 5:** Commit `feat(uang): hitungan batas jajan bulanan`.

### Task 2: Batas jajan di Pengaturan

**Files:**
- Modify: `src/lib/profile/actions.ts`, `src/lib/profile/queries.ts`, `src/app/(app)/pengaturan/page.tsx`
- Create: `src/app/(app)/pengaturan/snack-limit-form.tsx`
- Test: `tests/components/snack-limit-form.test.tsx`, `tests/lib/profile/snack-limit-action.test.ts`

**Interfaces:**
- Consumes: `SnackLimit`, `snackLimitSchema`, `snackLimitFrom`, `defaultExcluded` (Task 1).
- Produces:
  - `updateSnackLimit(input: SnackLimit): Promise<ActionResult>`
  - `getAccount()` juga mengembalikan `snackLimit: SnackLimit | null`
  - `SnackLimitForm({ limit: SnackLimit | null; categories: CategoryRow[] })` (menerima kategori pengeluaran saja)

- [ ] **Step 1: Tes gagal**
  - Aksi: menyimpan `{ data: { snack_limit: { amount, excluded } } }` saja (nama panggilan tidak ikut dikirim), lalu `revalidatePath('/')` dan `('/pengaturan')`; input tidak sah → error tanpa memanggil Supabase; sesi habis → "Sesi berakhir. Silakan masuk lagi."
  - Form: belum diatur → nominal kosong, Kos/Kuliah/Biaya admin tidak dicentang, sisanya dicentang. "800.000" lalu Simpan → `{ amount: 800000, excluded: [...] }` dan "Tersimpan.". Dikosongkan → `amount: null` dengan `excluded` tetap. "abc" → pesan galat, aksi tidak dipanggil. Semua centang dilepas dengan nominal terisi → "Pilih minimal satu kategori.". Kategori terhapus di `excluded` tidak ikut dikirim. Kategori baru tampil tercentang.
- [ ] **Step 2:** Jalankan kedua tes → FAIL.
- [ ] **Step 3:** Implementasi mengikuti pola `NicknameForm` + `useAction`.
- [ ] **Step 4:** PASS; eslint → 0.
- [ ] **Step 5:** Commit `feat(pengaturan): atur batas jajan bulanan`.

### Task 3: Batang jajan di Beranda

**Files:**
- Create: `src/components/home/snack-meter.tsx`
- Modify: `src/components/home/money-summary.tsx`, `src/app/(app)/page.tsx`, `src/app/globals.css` (token `--warning`), `docs/superpowers/specs/2026-12-13-pocketbook-design.md`
- Test: `tests/components/home/snack-meter.test.tsx`, `tests/components/home/money-summary.test.tsx`

**Interfaces:**
- Consumes: `SnackProgress`, `snackProgress` (Task 1); `getAccount().snackLimit` (Task 2).
- Produces: `SnackMeter({ progress: SnackProgress })`; `MoneySummary` mendapat prop `snack?: SnackProgress | null`.

- [ ] **Step 1: Tes gagal** — teks "Jajan bulan ini", "sisa Rp 320.000", "Rp 480.000 dari Rp 800.000", "± Rp 18.000/hari"; perDay null → tanpa "/hari"; `over` → "Lewat Rp 40.000", tanpa "sisa"; `role="meter"` dengan `aria-valuenow` tidak melebihi `aria-valuemax` dan `aria-valuetext` lengkap. `MoneySummary` tanpa `snack` → tidak ada "Jajan bulan ini".
- [ ] **Step 2:** Jalankan → FAIL.
- [ ] **Step 3:** Implementasi; lebar batang maksimal 100%; hijau `bg-primary`, oranye `bg-warning`, merah `bg-destructive`. Spesifikasi utama: baris "Anggaran" dan daftar Tampilan diperbarui.
- [ ] **Step 4:** PASS; eslint → 0.
- [ ] **Step 5:** Commit `feat(beranda): sisa batas jajan bulan ini`.

## Verifikasi akhir
- `npm test`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npx next build` → semuanya exit 0.
- Pane 375px: form di Pengaturan dan tiga keadaan batang (hijau, oranye, merah) terbaca dan tidak melebar. Data pemilik tidak disimpan atau diubah; keadaan batang dicek dengan data contoh sementara.
