# Animasi Menu dan Tombol + Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Isi halaman bergeser mengikuti urutan menu saat pindah menu, dan lingkaran hijau tombol + melebar menutup layar sebelum Catat tampil; tombol + jadi setengah menyembul.

**Architecture:** `tabTransition()` di `nav-items.ts` memberi `transitionTypes` (`nav-forward`/`nav-back`) ke tautan menu; `(app)/template.tsx` membungkus halaman dengan `<ViewTransition>` yang memetakan tipe itu ke kelas CSS geser; header, bilah bawah, dan sidebar diberi `view-transition-name` agar diam. Tombol + menjadi komponen klien `CatatButton` yang menggambar lingkaran (portal ke `body`) dan memanggil `router.push`.

**Tech Stack:** Next.js 16.5.1 (App Router, cacheComponents), React 19.3 (`ViewTransition`), Tailwind v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-pocketbook-animasi-menu-design.md`

## Global Constraints
- Panduan: `node_modules/next/dist/docs/app/guides/view-transitions.md`.
- Geser ±60px; keluar 150ms memudar + 400ms geser; masuk 210ms memudar (tunda 150ms) + 400ms geser.
- Lingkaran: melebar ±380ms, memudar ±220ms, warna `bg-primary`.
- `prefers-reduced-motion: reduce` → tanpa geser dan tanpa lingkaran.
- `usePathname` hanya di dalam Suspense; komponen di fallback menerima `pathname` lewat prop.
- Teks antarmuka berbahasa Indonesia; jangan jalankan prettier pada berkas.

## Review Focus
- Menu diketuk beruntun saat animasi berjalan: aplikasi tidak macet dan isi tidak dobel.
- Browser tanpa View Transitions: perpindahan tetap jalan tanpa galat.
- "Kurangi gerakan" aktif: tidak ada geser dan tidak ada lingkaran.
- Catat lambat/gagal dimuat setelah + ditekan: lingkaran tetap hilang (batas waktu).
- Ctrl/klik tengah pada +, atau + saat sudah di Catat: perilaku tautan biasa, tidak ada lingkaran tertinggal.

---

### Task 1: Arah geser per menu

**Files:**
- Modify: `src/components/nav/nav-items.ts`, `src/components/nav/bottom-nav.tsx`, `src/components/nav/sidebar.tsx`
- Test: `tests/components/nav-items.test.ts`, `tests/components/bottom-nav.test.tsx` (baru), `tests/components/sidebar.test.tsx`

**Interfaces:**
- Produces: `tabTransition(pathname: string | null, href: string): string[] | undefined` — `['nav-forward']` bila menu tujuan di kanan menu aktif, `['nav-back']` bila di kiri, `undefined` bila pathname null, tidak ada menu aktif (mis. `/pengaturan`), atau tujuan = menu aktif.

- [ ] **Step 1: Tes gagal** — `tabTransition('/', '/uang')` → `['nav-forward']`; `('/uang', '/kuliah')` → `['nav-back']`; `('/kuliah/matkul/x', '/')` → `['nav-back']`; `('/catat', '/uang')` → `['nav-forward']`; `('/pengaturan', '/kuliah')`, `('/kuliah', '/kuliah')`, `(null, '/uang')` → `undefined`. Tes kabel (mock `next/link` yang menulis `transitionTypes` ke `data-types`): bilah bawah di `/kuliah` → Beranda `nav-back`, Uang `nav-forward`; sidebar di `/pengaturan` → menu tanpa tipe.
- [ ] **Step 2:** `npx vitest run tests/components/nav-items.test.ts tests/components/bottom-nav.test.tsx tests/components/sidebar.test.tsx` → FAIL.
- [ ] **Step 3:** Tulis `tabTransition`; teruskan ke `transitionTypes` tautan menu (bukan tombol +) di bilah bawah dan sidebar.
- [ ] **Step 4:** Perintah yang sama → PASS; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat(nav): arah geser per menu`.

### Task 2: Geser halaman

**Files:**
- Create: `src/app/(app)/template.tsx`
- Modify: `src/app/globals.css`, `src/components/nav/app-header.tsx`, `src/components/nav/bottom-nav.tsx`, `src/components/nav/sidebar.tsx`

**Interfaces:**
- Consumes: tipe `nav-forward`/`nav-back` dari Task 1.

- [ ] **Step 1:** `template.tsx` merender `<ViewTransition enter={SLIDE} exit={SLIDE} default="none">` dengan `SLIDE = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }`.
- [ ] **Step 2:** `view-transition-name` `app-header`, `bottom-nav`, `sidebar` pada ketiga elemen; CSS dari panduan (grup diam z-index 100, old `display:none`, `::view-transition { pointer-events: none }`), kelas `.nav-forward`/`.nav-back` dengan keyframes `pb-fade`/`pb-slide`, dan blok reduced-motion.
- [ ] **Step 3:** `npm test` → semua lolos; `npm run lint` → 0; cek di pane 375px: Beranda→Uang geser kiri, Uang→Kuliah geser kanan, header dan bilah bawah diam; "Lihat semua" tidak bergeser.
- [ ] **Step 4:** Commit `feat(nav): isi halaman bergeser saat pindah menu`.

### Task 3: Tombol + dan lingkaran hijau

**Files:**
- Create: `src/components/nav/catat-button.tsx`
- Modify: `src/components/nav/bottom-nav.tsx`, `docs/superpowers/specs/2026-12-13-pocketbook-design.md` (§5.6 satu baris)
- Test: `tests/components/catat-button.test.tsx` (baru)

**Interfaces:**
- Produces: `CatatButton({ href, label, pathname, children })` — komponen klien; tautan bulat + dan lapisan `[data-catat-splash]` (aria-hidden, portal ke `body`).

- [ ] **Step 1: Tes gagal** — klik di `/` → `router.push('/catat')` dan `[data-catat-splash]` ada; rerender `pathname="/catat"` → lapisan hilang; Ctrl+klik → `push` tidak dipanggil, tanpa lapisan; `matchMedia('(prefers-reduced-motion: reduce)')` true → tanpa lapisan; klik saat `pathname="/catat"` → tanpa lapisan.
- [ ] **Step 2:** `npx vitest run tests/components/catat-button.test.tsx` → FAIL.
- [ ] **Step 3:** `CatatButton`: hitung pusat tombol dan skala sampai sudut terjauh layar; `el.animate` melebar lalu memudar setelah `pathname === href`; batas waktu 4 detik; tanpa `el.animate` lapisan langsung hilang saat tiba. Bentuk A: `li` `relative self-stretch`, tombol `absolute top-0 left-1/2 -translate-1/2`, `ring-[3px] ring-card`, bayangan lembut tanpa bayangan dalam.
- [ ] **Step 4:** Perintah yang sama → PASS; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat(nav): tombol + setengah menyembul dan lingkaran hijau melebar`.

### Task 4: Gundukan putih penanda menu (pembaruan)

Spec: bagian "Pembaruan: gundukan putih penanda menu".

**Files:**
- Modify: `src/components/nav/bottom-nav.tsx`, `docs/superpowers/specs/2026-12-13-pocketbook-design.md` (§5.6 satu baris)
- Test: `tests/components/bottom-nav.test.tsx`

**Interfaces:**
- Consumes: `NAV_ITEMS`, `isActive`, `tabTransition` (Task 1); `CatatButton` (Task 3, API tetap; tampilan lewat `className`).
- Produces: `[data-nav-bump]` (li aria-hidden) di bilah dan di lapisan tangkap; kolomnya di properti CSS `--nav-bump`.

- [ ] **Step 1: Tes gagal** — di `/kuliah`: kedua `[data-nav-bump]` ber-`--nav-bump` 1, tanpa `opacity-0`, ber-`motion-reduce:transition-none`; ikon Kuliah `-translate-y-[15px] scale-[1.18]`, ikon Beranda tidak; tanpa garis `bg-primary-ink`. Klik Uang → `--nav-bump` 3 dan ikon Uang naik, `aria-current` tetap di Kuliah; Ctrl+klik → tidak bergeser. Ketuk, pathname berganti, lalu kembali ke asal → gundukan di asal. `/pengaturan` setelah `/uang` → `opacity-0`, `--nav-bump` tetap 3. Tombol + `size-10` tanpa `-translate-y-1/2`; naik (`-translate-y-4`) hanya di `/catat`.
- [ ] **Step 2:** `npx vitest run tests/components/bottom-nav.test.tsx` → FAIL.
- [ ] **Step 3:** `bottom-nav.tsx`: state ketukan `{ href, from }` dibuang begitu pathname berubah; kolom terakhir disimpan untuk Pengaturan; gundukan `-top-5 size-14 rounded-full border bg-card [clip-path:inset(-8px_-8px_36px_-8px)]` bergeser `translate-x-[calc(var(--nav-bump)*100%)]`; satu `onClick` di `<nav>` untuk semua tautan (bilah, lapisan tangkap, +).
- [ ] **Step 4:** Perintah yang sama → PASS; `npm test` → semua lolos; `npm run lint` → 0.
- [ ] **Step 5:** Commit `feat(nav): gundukan putih penanda menu dan tombol + rata`.

## Verifikasi akhir
- `npm test` → semua lolos; `npm run lint` → 0; `npx next typegen && npx tsc --noEmit` → 0; `npx next build` → 0.
- Pane 375px: geser kedua arah, gundukan putih meluncur ke menu yang diketuk, tombol + rata di bilah, lingkaran hijau melebar lalu Catat tampil, konten bawah tidak tertutup bilah. Pane 1280px: sidebar diam, isi bergeser.
