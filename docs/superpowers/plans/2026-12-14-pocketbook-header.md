# Header dan Logo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Logo asli Pocketbook di dalam aplikasi, header HP (logo kiri → Beranda, roda gigi kanan → Pengaturan), dan Pengaturan keluar dari menu utama.

**Architecture:** Komponen `LogoMark` (SVG inline) dipakai oleh `Brand`. Komponen server `AppHeader` dipasang di layout `(app)` dan hanya tampil di HP. `NAV_ITEMS` tinggal empat item. Sidebar menaruh tautan Pengaturan di bagian bawahnya.

**Tech Stack:** Next.js 16.5 App Router (cacheComponents), React 19, Tailwind, lucide-react, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-pocketbook-header-design.md`

## Global Constraints

- Teks UI berbahasa Indonesia. Label aksesibel tombol roda gigi: `Pengaturan`.
- Bentuk dan warna logo persis seperti `public/icons/logo.svg`: viewBox `171 171 1705 1705`, `#107669`, `#f8ca15`, `#f4a00c`, `#165d59`, `#fdeec5`.
- Header HP hanya tampil di bawah 768px (`md:hidden`), dan tidak menempel di atas.
- Menu: Beranda · Kuliah · + · Uang (bilah bawah empat kolom). Pengaturan tidak ada di `NAV_ITEMS`.
- `usePathname` hanya di dalam Suspense (pola yang sudah dipakai sidebar dan bilah bawah).
- Sebelum `npx tsc --noEmit`, jalankan `npx next typegen`.

## Review Focus

- Pengaturan tetap bisa dibuka dari setiap halaman di HP (lewat header) dan di laptop (lewat sidebar). Dites di Task 2 dan 3.
- Di laptop, header HP tidak boleh muncul ganda di samping sidebar. Kelas `md:hidden` dites di Task 2.
- Tautan Pengaturan di sidebar disorot (`aria-current="page"`) saat berada di `/pengaturan`. Dites di Task 3.
- Logo tidak dibacakan dua kali oleh pembaca layar: SVG `aria-hidden`, nama tautan diambil dari teks "Pocketbook". Dites di Task 1 dan 2.
- Area bawah halaman tidak tertutup bilah bawah setelah jumlah kolomnya berubah. Diperiksa manual di verifikasi akhir.

---

### Task 1: Logo asli di `Brand`

**Files:**
- Create: `src/components/logo-mark.tsx`
- Modify: `src/components/brand.tsx`
- Test: `tests/components/brand.test.tsx`

**Interfaces:**
- Produces: `LogoMark({ className }: { className?: string })` (SVG `aria-hidden`); `Brand` keeps its props `{ className?, size?: 'md' | 'lg' }`, ganti koin "P" dengan `LogoMark` (`size-8` untuk md, `size-12` untuk lg).

- [ ] **Step 1: Tulis tes yang gagal**

```tsx
it('Brand memakai logo asli dan tulisan Pocketbook', () => {
  const { container } = render(<Brand />);
  expect(screen.getByText('Pocketbook')).toBeInTheDocument();
  const svg = container.querySelector('svg');
  expect(svg).toHaveAttribute('viewBox', '171 171 1705 1705');
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  expect(screen.queryByText('P')).toBeNull(); // koin sementara hilang
});
```

- [ ] **Step 2: Jalankan, pastikan gagal** — `npx vitest run tests/components/brand.test.tsx` → FAIL (tidak ada svg).
- [ ] **Step 3: Implementasi** — salin elemen `rect`/`circle`/`path` dari `public/icons/logo.svg` ke JSX `LogoMark` (tanpa metadata), lalu pakai di `Brand`.
- [ ] **Step 4: Jalankan, pastikan lolos** — perintah sama → PASS.
- [ ] **Step 5: Commit** — `feat(brand): logo asli di dalam aplikasi`

### Task 2: Header HP

**Files:**
- Create: `src/components/nav/app-header.tsx`
- Modify: `src/app/(app)/layout.tsx` (header di dalam `<main>`, sebelum `<Suspense>`)
- Test: `tests/components/app-header.test.tsx`

**Interfaces:**
- Consumes: `Brand` (Task 1), `NavIcon` / ikon `Settings`.
- Produces: `AppHeader()` (komponen server tanpa props).

- [ ] **Step 1: Tulis tes yang gagal**

```tsx
it('logo ke Beranda, roda gigi ke Pengaturan, hanya di HP', () => {
  render(<AppHeader />);
  expect(screen.getByRole('link', { name: 'Pocketbook' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: 'Pengaturan' })).toHaveAttribute('href', '/pengaturan');
  expect(screen.getByRole('banner')).toHaveClass('md:hidden');
});
```

- [ ] **Step 2: Jalankan, pastikan gagal** — `npx vitest run tests/components/app-header.test.tsx` → FAIL.
- [ ] **Step 3: Implementasi** — `<header>` flex `justify-between` dengan `Link href="/"` berisi `<Brand />` dan `Link href="/pengaturan" aria-label="Pengaturan"` berisi ikon roda gigi. Target sentuh minimal 44px. Di layout, kurangi jarak atas konten bila perlu supaya header + judul halaman tidak terlalu turun.
- [ ] **Step 4: Jalankan, pastikan lolos** — perintah sama → PASS.
- [ ] **Step 5: Commit** — `feat(nav): header HP dengan logo dan pengaturan`

### Task 3: Pengaturan keluar dari menu utama

**Files:**
- Modify: `src/components/nav/nav-items.ts`, `src/components/nav/bottom-nav.tsx` (`grid-cols-4`), `src/components/nav/sidebar.tsx`, `docs/superpowers/specs/2026-12-13-pocketbook-design.md` (§5.6)
- Test: `tests/components/nav-items.test.ts`, `tests/components/sidebar.test.tsx`

**Interfaces:**
- Produces: `NAV_ITEMS` = Beranda `/`, Kuliah `/kuliah`, Catat `/catat` (primary), Uang `/uang`. Sidebar: tautan `Pengaturan` (`/pengaturan`) di bawah (`mt-auto`), dengan `aria-current="page"` saat `isActive(pathname, '/pengaturan')`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// nav-items.test.ts
expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Beranda', 'Kuliah', 'Catat', 'Uang']);
expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/', '/kuliah', '/catat', '/uang']);

// sidebar.test.tsx — vi.mock('next/navigation', () => ({ usePathname: () => '/pengaturan' }))
it('Pengaturan di bawah sidebar dan disorot saat aktif', () => {
  render(<Sidebar />);
  const link = screen.getByRole('link', { name: /Pengaturan/ });
  expect(link).toHaveAttribute('href', '/pengaturan');
  expect(link).toHaveAttribute('aria-current', 'page');
  expect(within(screen.getByRole('navigation', { name: 'Navigasi utama' })).queryByRole('link', { name: /Pengaturan/ })).toBeNull();
});
```

- [ ] **Step 2: Jalankan, pastikan gagal** — `npx vitest run tests/components/nav-items.test.ts tests/components/sidebar.test.tsx` → FAIL.
- [ ] **Step 3: Implementasi**
  - Hapus Pengaturan dari `NAV_ITEMS` dan perbarui komentarnya.
  - Bilah bawah memakai `grid-cols-4`.
  - Di sidebar, tautan Pengaturan berada di luar `<nav aria-label="Navigasi utama">`, didorong ke bawah dengan `mt-auto`, dan memakai gaya item biasa.
  - Spec §5.6: header HP (logo → Beranda, roda gigi → Pengaturan); bilah bawah Beranda · Kuliah · + · Uang; sidebar dengan Pengaturan di bawah.
- [ ] **Step 4: Jalankan, pastikan lolos** — perintah sama → PASS.
- [ ] **Step 5: Commit** — `feat(nav): pengaturan pindah ke header dan bawah sidebar`

## Verifikasi akhir

- [ ] `npm test`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npx next build` — semuanya exit 0.
- [ ] Pane browser 375px:
  - Header tampil dengan logo di kiri dan roda gigi di kanan, dan keduanya menuju halaman yang benar.
  - Bilah bawah berisi 4 menu tanpa terpotong, dan konten paling bawah tidak tertutup.
  - Halaman login memakai logo asli.
- [ ] Pane browser lebar laptop: tidak ada header HP, sidebar memakai logo asli, dan Pengaturan ada di bawah.
