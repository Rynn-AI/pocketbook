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

## Verifikasi akhir
- `npm test` → semua lolos; `npm run lint` → 0; `npx next typegen && npx tsc --noEmit` → 0; `npx next build` → 0.
- Pane 375px: geser kedua arah, tombol + bulat penuh setengah menyembul, lingkaran hijau melebar lalu Catat tampil, konten bawah tidak tertutup bilah. Pane 1280px: sidebar diam, isi bergeser.
