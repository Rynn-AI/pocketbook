# Pocketbook, Rencana 2: Kuliah

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Pembaca manusia (pemilik):** di Claude Code cukup bilang *"Kerjakan rencana docs/superpowers/plans/2026-12-13-pocketbook-2-kuliah.md"*. Langkah **👤 PEMILIK** dikerjakan atau disetujui olehmu sendiri.

**Goal:** Tab **Kuliah** yang lengkap: semester (dengan minggu libur/ujian), mata kuliah, jadwal mingguan yang membuat sesi otomatis, tampilan *Hari ini/Besok*, kalender minggu & bulan, halaman sesi (topik, foto papan tulis, catatan yang tersimpan otomatis), dokumen per mata kuliah, dan info penyimpanan terpakai.

**Architecture:** Sama dengan Rencana 1. Aturan sesi (pembuatan otomatis, perubahan jadwal, sesi sebelumnya), tanggal, dan aturan file adalah fungsi murni di `src/lib/kuliah/*` yang dites dengan Vitest. Query di server component (`queries.ts`, server-only), perubahan lewat server action (`actions.ts`). File disimpan di Supabase Storage bucket privat `kuliah`: browser mengunggah langsung (dibatasi policy per folder user), lalu server action mencatat metadatanya. File ditampilkan lewat signed URL.

**Tech Stack:** yang sudah ada (Next.js 16, Supabase, Zod 4, Vitest, shadcn base-nova, lucide-react) + `react-markdown` untuk menampilkan catatan.

**Spec:** `docs/superpowers/specs/2026-12-13-pocketbook-design.md` (§5.4; juga §3 Batasan dan §5.6 Navigasi)

**Cakupan:** §5.4 seluruhnya.
**Belum termasuk:** §5.5 Pengingat (Rencana 3), README/screenshot/skrip data palsu (Rencana 3), hapus semester/mata kuliah (tidak ada hapus di v1, sama seperti dompet).

## Global Constraints

- Semua teks tampilan **berbahasa Indonesia**. Jam ditulis `09.00`, rentang `09.00–10.40`.
- Zona waktu `Asia/Jakarta`. "Hari ini" di server component memakai `todayJakartaNow()` (`src/lib/today.ts`); di server action memakai `todayJakarta()` (`src/lib/dates.ts`). Aritmetika tanggal memakai string `YYYY-MM-DD` dan UTC, tidak pernah zona waktu lokal.
- Hari dalam seminggu memakai ISO: `1 = Senin` … `7 = Minggu`.
- Setiap tabel baru: `user_id uuid not null default auth.uid() references auth.users on delete cascade`, RLS aktif, satu policy `for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))`, dan `grant select, insert, update, delete … to authenticated`.
- File **privat**: bucket `kuliah` (`public = false`), path selalu diawali `<user_id>/`, dibuka hanya lewat signed URL (berlaku 1 jam).
- Paket gratis: batas penyimpanan dihitung **1 GiB** (`1024 ** 3` byte), peringatan mulai **80%**.
- Foto dikompres di perangkat: sisi terpanjang **1600 px**, JPEG kualitas **0,8**. Dokumen maksimal **10 MiB** per file (juga `file_size_limit` bucket).
- Tidak ada fitur AI. Tidak menyimpan PPT.
- Pola Next.js 16 dari Rencana 1 tetap berlaku: isi async tiap `page.tsx` dibungkus `<Suspense fallback={<PageSkeleton />}>`; `usePathname()` hanya di dalam Suspense; jalankan `npx next typegen` sebelum `npx tsc --noEmit`.
- Id dari URL diperiksa dengan `isUuid` (`src/lib/ids.ts`) sebelum query; tidak valid atau tidak ditemukan → `notFound()`.
- Tampilan memakai token tema yang ada (`globals.css`: krem + sage) dan komponen yang ada (`PageHeader`, `SectionHeading`, `surface`, `Button`, `Input`, `NativeSelect`). Warna baru hanya daftar `COURSE_COLORS` di Task 4.

## Review Focus

1. **Minggu libur/ujian.** Sesi tidak dibuat pada tanggal di dalam rentang libur, termasuk tanggal awal dan akhirnya. Dites di Task 3.
2. **Jadwal diubah di tengah semester.** Sesi yang sudah lewat, hari ini, berisi (topik/catatan/foto), dibatalkan, digeser, atau dibuat manual tidak boleh terhapus, dan nomor sesi lama tidak berubah. Dites di Task 3.
3. **"Hari ini" menurut WIB dan pergantian tahun.** `addDays('2026-12-31', 1)` harus `'2027-01-01'`, dan daftar Hari ini/Besok dihitung dari tanggal WIB yang diberikan, bukan jam server. Dites di Task 2 dan Task 3.
4. **Foto kamera HP besar dan dokumen terlalu besar.** Foto 4000×3000 menjadi 1600×1200 tanpa pernah diperbesar, dan dokumen > 10 MiB ditolak sebelum diunggah dengan pesan yang jelas. Dites di Task 5.
5. **Nama file aneh dan path milik orang lain.** `../tugas akhir (final)!.pdf` menjadi nama aman, dan server menolak metadata yang path-nya bukan milik user/sesi tersebut. Dites di Task 5 (`sanitizeFileName`, `isOwnedPath`), dipakai di Task 10–11.

---

## File Structure

```
supabase/migrations/<timestamp>_kuliah_schema.sql   # tabel kuliah, RLS, bucket + policy storage
src/lib/action-result.ts                            # ActionResult (dipindah dari money/actions.ts)
src/lib/dates.ts                                    # + addDays, isoWeekday, startOfWeek, monthGrid
src/lib/kuliah/
  types.ts          # baris tabel
  time.ts           # normalizeTime, formatTime, formatTimeRange, WEEKDAYS
  sessions.ts       # generateSessionDates, planScheduleChange, previousSession, todayAndTomorrow, ...
  schemas.ts        # Zod + COURSE_COLORS
  storage.ts        # batas, formatBytes, fitWithin, sanitizeFileName, path, isOwnedPath
  compress-image.ts # browser-only: kompres foto
  queries.ts        # server-only
  actions.ts        # 'use server'
src/components/kuliah/
  kuliah-tabs.tsx, session-card.tsx, schedule-editor.tsx, notes-editor.tsx,
  use-autosave.ts, photo-uploader.tsx, photo-gallery.tsx, document-list.tsx, storage-meter.tsx
src/app/(app)/kuliah/
  page.tsx                       # Hari ini & Besok
  semester/page.tsx, semester/semester-form.tsx
  kalender/page.tsx
  matkul/page.tsx, matkul/course-form.tsx
  matkul/[id]/page.tsx           # info, jadwal, sesi, dokumen
  sesi/[id]/page.tsx, sesi/[id]/session-form.tsx
tests/lib/kuliah/*.test.ts, tests/components/kuliah/*.test.tsx
```

---

### Task 1: Skema database Kuliah + bucket Storage

**Files:**
- Create: `supabase/migrations/<timestamp>_kuliah_schema.sql` (lewat `npx supabase migration new kuliah_schema`)
- Modify: `src/lib/supabase/database.types.ts` (generate)

**Interfaces:**
- Produces: tabel di bawah dengan kolom persis seperti tipe di Task 4, bucket `kuliah`.

- [ ] **Step 1: Tulis migrasi**

Tabel (semua juga punya `id uuid pk default gen_random_uuid()`, `user_id` sesuai Global Constraints, `created_at timestamptz not null default now()`):
- `semesters(name text not null check (length(trim(name)) > 0), starts_on date not null, ends_on date not null, is_active boolean not null default false, check (ends_on >= starts_on))` + `create unique index semesters_one_active on semesters (user_id) where is_active`
- `semester_breaks(semester_id uuid not null references semesters on delete cascade, starts_on date not null, ends_on date not null, label text, check (ends_on >= starts_on))`
- `courses(semester_id uuid not null references semesters on delete restrict, name text not null check (length(trim(name)) > 0), code text, lecturer text, color text not null)`
- `course_schedules(course_id uuid not null references courses on delete cascade, weekday smallint not null check (weekday between 1 and 7), start_time time not null, end_time time not null, location text, class_code text, check (end_time > start_time))`
- `class_sessions(course_id uuid not null references courses on delete cascade, schedule_id uuid references course_schedules on delete set null, number int not null check (number > 0), occurs_on date not null, start_time time not null, end_time time not null, location text, status text not null default 'scheduled' check (status in ('scheduled','cancelled')), source text not null check (source in ('auto','manual')), edited boolean not null default false, topic text, notes text, check (end_time > start_time))`
- `session_photos(session_id uuid not null references class_sessions on delete cascade, storage_path text not null unique, size_bytes bigint not null check (size_bytes > 0), width int not null, height int not null)`
- `course_documents(course_id uuid not null references courses on delete cascade, title text not null, file_name text not null, mime_type text not null, storage_path text not null unique, size_bytes bigint not null check (size_bytes > 0))`

Index: `class_sessions (user_id, occurs_on)`, `class_sessions (course_id)`, `courses (semester_id)`, `session_photos (session_id)`, `course_documents (course_id)`.

Storage:
```sql
insert into storage.buckets (id, name, public, file_size_limit)
values ('kuliah', 'kuliah', false, 10485760);

create policy "kuliah: hanya folder sendiri" on storage.objects for all to authenticated
  using (bucket_id = 'kuliah' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'kuliah' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

- [ ] **Step 2: 👤 PEMILIK menyetujui, lalu dorong migrasi**

Run: `npx supabase db push --remote --dry-run`, lalu (setelah pemilik setuju) `npx supabase db push --remote` (pola dari Rencana 1, lihat ledger Task 2)
Expected: satu migrasi `kuliah_schema` diterapkan tanpa error.

- [ ] **Step 3: Verifikasi (read-only)**

Run: `npx supabase db query --remote --read-only "select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in ('semesters','semester_breaks','courses','course_schedules','class_sessions','session_photos','course_documents')"` dan `"select id, public, file_size_limit from storage.buckets where id='kuliah'"`
Expected: 7 baris `rowsecurity = true`; bucket `kuliah`, `public = false`, `10485760`.

- [ ] **Step 4: Generate tipe**

Run: `npx supabase gen types typescript --linked` → tulis ke `src/lib/supabase/database.types.ts` (UTF-8 tanpa BOM), lalu `npx tsc --noEmit`.
Expected: exit 0.

- [ ] **Step 5: Commit** — `git commit -m "feat(db): skema kuliah, RLS, bucket privat kuliah"`

---

### Task 2: Tanggal & jam

**Files:**
- Modify: `src/lib/dates.ts`, `tests/lib/dates.test.ts`
- Create: `src/lib/kuliah/time.ts`, `tests/lib/kuliah/time.test.ts`

**Interfaces:**
- Produces:
```ts
// dates.ts
addDays(date: string, n: number): string
isoWeekday(date: string): number          // 1 = Senin … 7 = Minggu
startOfWeek(date: string): string         // Senin di minggu itu
monthGrid(month: string): string[][]      // minggu-minggu (Senin–Minggu) yang menutupi bulan itu
// kuliah/time.ts
WEEKDAYS: readonly ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']
normalizeTime(t: string): string          // '09:00:00' | '09:00' → '09:00'
formatTime(t: string): string             // '09:00:00' → '09.00'
formatTimeRange(start: string, end: string): string   // '09.00–10.40'
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
expect(isoWeekday('2026-09-07')).toBe(1);
expect(isoWeekday('2026-12-13')).toBe(7);
expect(startOfWeek('2026-12-13')).toBe('2026-12-07');
expect(startOfWeek('2026-12-07')).toBe('2026-12-07');
const g = monthGrid('2026-12');
expect(g).toHaveLength(5);
expect(g[0][0]).toBe('2026-11-30');
expect(g[4][6]).toBe('2027-01-03');
expect(g.every((w) => w.length === 7)).toBe(true);
expect(normalizeTime('09:00:00')).toBe('09:00');
expect(formatTime('13:05:00')).toBe('13.05');
expect(formatTimeRange('09:00:00', '10:40')).toBe('09.00–10.40');
```

- [ ] **Step 2: Jalankan, pastikan gagal** — `npx vitest run tests/lib/dates.test.ts tests/lib/kuliah/time.test.ts` → FAIL (fungsi belum ada).
- [ ] **Step 3: Implementasikan** — parse dengan `new Date(`${date}T00:00:00Z`)` dan baca/atur bagian UTC.
- [ ] **Step 4: Jalankan, pastikan lolos** — PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(kuliah): utilitas tanggal & jam"`

---

### Task 3: Tipe baris + aturan sesi

**Files:**
- Create: `src/lib/kuliah/types.ts`, `src/lib/kuliah/sessions.ts`, `tests/lib/kuliah/sessions.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces:
```ts
// types.ts (kolom = migrasi Task 1, tanpa user_id/created_at kecuali disebut)
SemesterRow { id; name; starts_on; ends_on; is_active: boolean }
SemesterBreakRow { id; semester_id; starts_on; ends_on; label: string | null }
CourseRow { id; semester_id; name; code: string | null; lecturer: string | null; color: string }
ScheduleRow { id; course_id; weekday: number; start_time; end_time; location: string | null; class_code: string | null }
ClassSessionRow { id; course_id; schedule_id: string | null; number: number; occurs_on; start_time; end_time;
  location: string | null; status: 'scheduled' | 'cancelled'; source: 'auto' | 'manual'; edited: boolean;
  topic: string | null; notes: string | null }
SessionPhotoRow { id; session_id; storage_path; size_bytes: number; width: number; height: number; created_at: string }
CourseDocumentRow { id; course_id; title; file_name; mime_type; storage_path; size_bytes: number; created_at: string }

// sessions.ts
export interface SemesterRange { starts_on: string; ends_on: string; breaks: { starts_on: string; ends_on: string }[] }
export interface ScheduleSlot { id: string; weekday: number; start_time: string; end_time: string; location: string | null }
export interface PlannedSession { schedule_id: string; occurs_on: string; start_time: string; end_time: string; location: string | null }
export interface NewSession extends PlannedSession { course_id: string; number: number; source: 'auto' }

export interface SessionTimeUpdate { id: string; start_time: string; end_time: string; location: string | null }

generateSessionDates(range: SemesterRange, from: string, schedules: ScheduleSlot[]): PlannedSession[]
hasContent(s: Pick<ClassSessionRow,'id'|'topic'|'notes'>, photoSessionIds: Set<string>): boolean
nextSessionNumber(sessions: { number: number }[]): number      // nomor terbesar + 1, atau 1 kalau kosong
planScheduleChange(a: { courseId: string; range: SemesterRange; schedules: ScheduleSlot[];
  existing: ClassSessionRow[]; photoSessionIds: Set<string>; today: string }):
  { deleteIds: string[]; update: SessionTimeUpdate[]; create: NewSession[] }
previousSession<T extends Pick<ClassSessionRow,'id'|'occurs_on'|'start_time'|'status'>>(sessions: T[], current: T): T | null
todayAndTomorrow<T extends Pick<ClassSessionRow,'occurs_on'|'start_time'>>(sessions: T[], today: string): { today: T[]; tomorrow: T[] }
```

Aturan yang tidak ditentukan oleh signature:
- `generateSessionDates`: semua tanggal `max(from, starts_on)`..`ends_on` yang `isoWeekday` cocok dengan slot, kecuali tanggal di dalam rentang libur (inklusif). Urut `occurs_on`, lalu `start_time`. Jam dinormalkan ke `HH:MM`.
- `hasContent`: `topic` atau `notes` tidak kosong setelah `trim`, atau `id` ada di `photoSessionIds`.
- Kandidat = `generateSessionDates(range, from, schedules)`. `from` = `starts_on` kalau `existing` kosong (pengisian pertama, termasuk minggu yang sudah lewat); selain itu `addDays(today, 1)`.
- Sesi **boleh diganti** kalau `source = 'auto'`, `!edited`, `status = 'scheduled'`, `occurs_on > today`, dan `!hasContent`. Sesi lain selalu dipertahankan apa adanya.
- Sesi yang boleh diganti **cocok** dengan kandidat kalau `schedule_id` dan `occurs_on` sama. Sesi yang cocok dipertahankan (nomornya tetap). Kalau jam atau lokasinya beda, masukkan ke `update`.
- Sesi yang boleh diganti dan tidak cocok dengan kandidat mana pun → `deleteIds`.
- Kandidat dibuang kalau sudah cocok, atau kalau ada sesi yang dipertahankan dengan `occurs_on` dan `start_time` (dinormalkan) yang sama.
- Kandidat sisanya → `create`, urut kronologis, bernomor mulai `nextSessionNumber(semua sesi yang tidak dihapus)`. Dengan begitu nomor sesi yang sudah ada tidak pernah berubah dan nomor sesi batal tidak dipakai ulang.
- `previousSession`: sesi bukan `cancelled` dengan (`occurs_on`, `start_time`) terbesar yang lebih kecil dari sesi sekarang.
- `todayAndTomorrow`: termasuk sesi batal (ditampilkan dicoret), urut `start_time`.

- [ ] **Step 1: Tulis tes yang gagal** (semester `2026-09-07`..`2026-10-04`, `2026-09-07` = Senin; `mon` = slot Senin `09:00`–`10:40`)

```ts
it('satu jadwal Senin → 4 sesi', () => {
  expect(generateSessionDates(range, range.starts_on, [mon]).map((s) => s.occurs_on))
    .toEqual(['2026-09-07', '2026-09-14', '2026-09-21', '2026-09-28']);
});
it('minggu libur dilewati, batasnya inklusif', () => {
  const r = { ...range, breaks: [{ starts_on: '2026-09-14', ends_on: '2026-09-21' }] };
  expect(generateSessionDates(r, r.starts_on, [mon]).map((s) => s.occurs_on)).toEqual(['2026-09-07', '2026-09-28']);
});
it('dua jadwal di hari yang sama diurutkan menurut jam', () => {
  const sore = { ...mon, id: 'sc2', start_time: '13:00', end_time: '14:40' };
  const first = generateSessionDates(range, range.starts_on, [sore, mon]).slice(0, 2);
  expect(first.map((s) => s.start_time)).toEqual(['09:00', '13:00']);
});
it('pengisian pertama di tengah semester tetap membuat sesi dari awal, nomor 1..4', () => {
  const p = planScheduleChange({ courseId: 'c1', range, schedules: [mon], existing: [], photoSessionIds: new Set(), today: '2026-09-20' });
  expect(p.create.map((s) => s.number)).toEqual([1, 2, 3, 4]);
  expect(p.deleteIds).toEqual([]);
});
// base: existing #1 09-07, #2 09-14, #3 09-21 (topic 'Rekursi'), #4 09-28 (kosong), semua schedule_id 'sc1'; today 09-15
it('jadwal disimpan ulang tanpa perubahan → tidak ada yang dihapus, diubah, atau dibuat', () => {
  expect(planScheduleChange({ ...base, schedules: [mon] })).toEqual({ deleteIds: [], update: [], create: [] });
});
it('ruangan berubah → sesi akan datang yang kosong diperbarui, nomornya tetap', () => {
  const p = planScheduleChange({ ...base, schedules: [{ ...mon, location: 'R. 702' }] });
  expect(p.update).toEqual([{ id: 's4', start_time: '09:00', end_time: '10:40', location: 'R. 702' }]);
  expect(p.deleteIds).toEqual([]); expect(p.create).toEqual([]);
});
it('jadwal sc1 dipindah ke Selasa: hanya sesi akan datang yang kosong diganti', () => {
  const tue = { ...mon, weekday: 2 };
  const p = planScheduleChange({ ...base, schedules: [tue] });
  expect(p.deleteIds).toEqual(['s4']);
  expect(p.create.map((s) => [s.occurs_on, s.number])).toEqual([['2026-09-22', 4], ['2026-09-29', 5]]);
});
it('tambah jadwal kedua → sesi lama tidak dinomori ulang, sesi baru melanjutkan nomor terbesar', () => {
  const thu = { ...mon, id: 'sc2', weekday: 4 };
  const p = planScheduleChange({ ...base, schedules: [mon, thu] });
  expect(p.deleteIds).toEqual([]);
  expect(p.create.map((s) => [s.occurs_on, s.number])).toEqual([['2026-09-17', 5], ['2026-09-24', 6], ['2026-10-01', 7]]);
});
it.each([
  ['dibatalkan', { status: 'cancelled' }],
  ['digeser', { edited: true }],
  ['manual', { source: 'manual' }],
  ['hari ini', { occurs_on: '2026-09-15' }],
])('sesi %s tidak dihapus', (_label, patch) => { /* s4 diberi patch, jadwal dipindah ke Selasa → deleteIds kosong */ });
it('sesi batal tetap memegang nomornya', () => { /* s4 batal, jadwal dipindah ke Selasa → create bernomor 5 dan 6 */ });
it('sesi dengan foto tidak dihapus', () => { /* photoSessionIds = new Set(['s4']) → deleteIds kosong */ });
it('previousSession melewati sesi batal', () => { /* #1 09-07, #2 09-14 batal, #3 09-21 → previous(#3) = #1; previous(#1) = null */ });
it('todayAndTomorrow memakai tanggal yang diberikan', () => {
  const r = todayAndTomorrow(list, '2026-12-31');  // list berisi 12-31 13:00, 12-31 08:00, 2027-01-01 09:00, 2027-01-02
  expect(r.today.map((s) => s.start_time)).toEqual(['08:00', '13:00']);
  expect(r.tomorrow).toHaveLength(1);
});
```

- [ ] **Step 2: Jalankan, pastikan gagal** — `npx vitest run tests/lib/kuliah/sessions.test.ts` → FAIL.
- [ ] **Step 3: Implementasikan `sessions.ts`** sesuai aturan di atas.
- [ ] **Step 4: Jalankan, pastikan lolos** — PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(kuliah): tipe baris & aturan sesi"`

---

### Task 4: Validasi input

**Files:**
- Create: `src/lib/kuliah/schemas.ts`, `tests/lib/kuliah/schemas.test.ts`

**Interfaces:**
- Consumes: `MAX_DOCUMENT_BYTES` (Task 5; boleh didefinisikan lebih dulu di `storage.ts` dalam task ini).
- Produces:
```ts
// schemas.ts
COURSE_COLORS = ['#5b7a34','#b0563a','#48697d','#a0703f','#7a4e6b','#2f7f78','#b8902f','#6b6f80'] as const
semesterInputSchema   // { name, startsOn, endsOn, breaks: { startsOn, endsOn, label? }[] (maks 10) }
courseInputSchema     // { name (1–60), code? (≤20), lecturer? (≤60), color: hex }
scheduleListSchema    // { id?: uuid, weekday 1..7, startTime 'HH:MM', endTime 'HH:MM', location? (≤60), classCode? (≤20) }[] (maks 7)
type ScheduleListValue = z.output<typeof scheduleListSchema>
type SemesterInputValue = z.input<typeof semesterInputSchema>   // dipakai form semester
sessionEditSchema     // { number 1..99, occursOn, startTime, endTime, location? }
sessionContentSchema  // { topic?: ≤120, notes?: ≤20000 }
photoInputSchema      // { path, sizeBytes > 0, width > 0, height > 0 }
documentInputSchema   // { title (1–80), path, fileName, mimeType, sizeBytes 1..MAX_DOCUMENT_BYTES }
```
Teks opsional yang kosong setelah `trim` menjadi `undefined`.

- [ ] **Step 1: Tulis tes yang gagal** — pesan error persis:

```ts
expect(err(semesterInputSchema, { ...sem, endsOn: '2026-09-01' })).toBe('Tanggal selesai harus setelah tanggal mulai');
expect(err(semesterInputSchema, { ...sem, breaks: [{ startsOn: '2027-02-01', endsOn: '2027-02-07' }] }))
  .toBe('Minggu libur harus di dalam rentang semester');
expect(err(scheduleListSchema, [{ weekday: 1, startTime: '10:00', endTime: '09:00' }])).toBe('Jam selesai harus setelah jam mulai');
expect(err(scheduleListSchema, [{ weekday: 8, startTime: '09:00', endTime: '10:00' }])).toBe('Pilih hari');
expect(err(courseInputSchema, { name: '   ', color: '#5b7a34' })).toBe('Nama mata kuliah wajib diisi');
expect(courseInputSchema.parse({ name: 'Algoritma', code: '  ', color: '#5b7a34' }).code).toBeUndefined();
expect(scheduleListSchema.safeParse([]).success).toBe(true);   // semua jadwal boleh dihapus
```

- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasikan** (Zod 4: `z.iso.date()`, `{ error: ... }`, regex jam `/^([01]\d|2[0-3]):[0-5]\d$/`).
- [ ] **Step 4: Jalankan, pastikan lolos.**
- [ ] **Step 5: Commit** — `git commit -m "feat(kuliah): validasi input"`

---

### Task 5: Aturan file & penyimpanan

**Files:**
- Create: `src/lib/kuliah/storage.ts`, `tests/lib/kuliah/storage.test.ts`, `src/lib/kuliah/compress-image.ts`

**Interfaces:**
- Produces:
```ts
STORAGE_LIMIT_BYTES = 1024 ** 3; STORAGE_WARN_RATIO = 0.8; MAX_DOCUMENT_BYTES = 10 * 1024 ** 2
PHOTO_MAX_SIDE = 1600; PHOTO_QUALITY = 0.8; STORAGE_BUCKET = 'kuliah'
storageStatus(usedBytes: number): { usedBytes: number; limitBytes: number; ratio: number; warn: boolean; full: boolean }
formatBytes(n: number): string
fitWithin(width: number, height: number, max: number): { width: number; height: number }
sanitizeFileName(name: string): string            // maksimal 80 karakter, ekstensi dipertahankan (huruf kecil)
photoPath(userId: string, sessionId: string, fileId: string): string          // `${userId}/foto/${sessionId}/${fileId}.jpg`
documentPath(userId: string, courseId: string, fileId: string, fileName: string): string // `${userId}/dokumen/${courseId}/${fileId}-${sanitizeFileName(fileName)}`
isOwnedPath(path: string, userId: string, kind: 'foto' | 'dokumen', parentId: string): boolean
validateDocumentFile(f: { name: string; size: number }): string | null
// compress-image.ts (browser saja, tanpa tes unit)
compressImage(file: File): Promise<{ blob: Blob; width: number; height: number }>
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
expect(fitWithin(1000, 3000, 1600)).toEqual({ width: 533, height: 1600 });
expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });     // tidak diperbesar
expect(sanitizeFileName('../tugas akhir (final)!.pdf')).toBe('tugas-akhir-final.pdf');
expect(sanitizeFileName('Laporan Proyek.DOCX')).toBe('Laporan-Proyek.docx');
expect(sanitizeFileName('🙂.pdf')).toBe('berkas.pdf');
const long = sanitizeFileName(`${'a'.repeat(200)}.pdf`);
expect(long.length).toBeLessThanOrEqual(80); expect(long.endsWith('.pdf')).toBe(true);
expect(isOwnedPath('u1/foto/s1/x.jpg', 'u1', 'foto', 's1')).toBe(true);
expect(isOwnedPath('u2/foto/s1/x.jpg', 'u1', 'foto', 's1')).toBe(false);
expect(isOwnedPath('u1/foto/s1/../../u2/x.jpg', 'u1', 'foto', 's1')).toBe(false);
expect(isOwnedPath('u1/dokumen/s1/x.jpg', 'u1', 'foto', 's1')).toBe(false);
expect(isOwnedPath('u1/foto/s1/', 'u1', 'foto', 's1')).toBe(false);
expect(validateDocumentFile({ name: 'a.pdf', size: MAX_DOCUMENT_BYTES })).toBeNull();
expect(validateDocumentFile({ name: 'a.pdf', size: MAX_DOCUMENT_BYTES + 1 })).toBe('Ukuran file maksimal 10 MB');
expect(validateDocumentFile({ name: 'a.pdf', size: 0 })).toBe('File kosong');
expect(formatBytes(0)).toBe('0 B'); expect(formatBytes(1536)).toBe('1,5 KB');
expect(formatBytes(10 * 1024 ** 2)).toBe('10 MB'); expect(formatBytes(1024 ** 3)).toBe('1 GB');
expect(storageStatus(900 * 1024 ** 2)).toMatchObject({ warn: true, full: false });
expect(storageStatus(1024 ** 3)).toMatchObject({ warn: true, full: true });
expect(storageStatus(100 * 1024 ** 2).warn).toBe(false);
```

- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasikan `storage.ts`**, lalu `compressImage`: `createImageBitmap(file, { imageOrientation: 'from-image' })`, ukuran dari `fitWithin(..., PHOTO_MAX_SIDE)`, gambar ke `<canvas>`, `canvas.toBlob(cb, 'image/jpeg', PHOTO_QUALITY)`. Kalau gagal membaca gambar, lempar `Error('Format foto tidak didukung')`.
- [ ] **Step 4: Jalankan, pastikan lolos.**
- [ ] **Step 5: Commit** — `git commit -m "feat(kuliah): aturan file, kompres foto, batas penyimpanan"`

---

### Task 6: Data layer Kuliah

**Files:**
- Create: `src/lib/action-result.ts`, `src/lib/kuliah/queries.ts`, `src/lib/kuliah/actions.ts`
- Modify: `src/lib/money/actions.ts` (impor `ActionResult` dari `@/lib/action-result` dan re-export tipenya; perilaku tidak berubah)

**Interfaces:**
- Consumes: `createClient` (server), `fetchAllPages`, Task 3–5.
- Produces:
```ts
// queries.ts (import 'server-only')
getSemesters(): Promise<(SemesterRow & { breaks: SemesterBreakRow[] })[]>          // urut starts_on desc
getActiveSemester(): Promise<(SemesterRow & { breaks: SemesterBreakRow[] }) | null>
getCourses(semesterId: string): Promise<CourseRow[]>                                 // urut name
getCourse(id: string): Promise<{ course: CourseRow; schedules: ScheduleRow[]; sessions: ClassSessionRow[];
  photoCounts: Record<string, number>; documents: (CourseDocumentRow & { url: string; downloadUrl: string })[] } | null>
getSessionsInRange(from: string, to: string): Promise<(ClassSessionRow & { course: Pick<CourseRow,'id'|'name'|'color'> })[]>
getSessionDetail(id: string): Promise<{ session: ClassSessionRow; course: CourseRow; previous: ClassSessionRow | null;
  photos: (SessionPhotoRow & { url: string })[] } | null>
getStorageUsage(): Promise<number>        // jumlah size_bytes foto + dokumen (pakai fetchAllPages)
getUserId(): Promise<string>              // dari getClaims().sub

// actions.ts ('use server')
createSemester(input: unknown): Promise<ActionResult>         // semester pertama otomatis aktif
updateSemester(id: string, input: unknown): Promise<ActionResult>   // ganti semua libur, lalu replan tiap mata kuliahnya
setActiveSemester(id: string): Promise<ActionResult>
createCourse(input: unknown): Promise<{ ok: true; id: string } | { ok: false; error: string }>  // ke semester aktif
updateCourse(id: string, input: unknown): Promise<ActionResult>
saveSchedules(courseId: string, input: unknown): Promise<{ ok: true; created: number; removed: number } | { ok: false; error: string }>
updateSession(id: string, input: unknown): Promise<ActionResult>          // set edited = true
setSessionCancelled(id: string, cancelled: boolean): Promise<ActionResult>
createManualSession(courseId: string, input: unknown): Promise<{ ok: true; id: string } | { ok: false; error: string }>
saveSessionContent(id: string, input: unknown): Promise<ActionResult>
addSessionPhoto(sessionId: string, input: unknown): Promise<ActionResult>
deleteSessionPhoto(photoId: string): Promise<ActionResult>
addCourseDocument(courseId: string, input: unknown): Promise<ActionResult>
deleteCourseDocument(id: string): Promise<ActionResult>
```

- [ ] **Step 1: Implementasikan.** Aturan:
- Sama dengan Rencana 1: validasi Zod (error pertama dikembalikan), error DB → `'Gagal menyimpan, coba lagi.'` + `console.error`, cek `getClaims()` di awal, `revalidatePath('/', 'layout')` setelah berhasil.
- `setActiveSemester`: set semua `is_active = false`, lalu yang dipilih `true` (urutan ini wajib karena index unik).
- `createCourse` tanpa semester aktif → `'Buat semester dulu'`.
- `saveSchedules`: hapus jadwal yang tidak ada di input (sesinya jadi `schedule_id = null`), update yang punya `id`, sisipkan yang baru, lalu jalankan helper internal `replanCourse(supabase, courseId, today)`: muat semester+libur, jadwal, sesi, dan id sesi yang punya foto, jalankan `planScheduleChange`, lalu hapus `deleteIds`, terapkan `update`, dan sisipkan `create`. Kembalikan `created = create.length` dan `removed = deleteIds.length`.
- `createManualSession`: `source = 'manual'`; nomor dari input (formnya memberi default `nextSessionNumber`).
- `addSessionPhoto`/`addCourseDocument`: tolak dengan `'File tidak valid'` kalau `!isOwnedPath(path, userId, kind, parentId)`.
- `deleteSessionPhoto`/`deleteCourseDocument`: ambil baris, hapus objek storage, lalu hapus baris.
- Signed URL berlaku 3600 detik; `downloadUrl` memakai `{ download: file_name }`.

- [ ] **Step 2: Jalankan semua tes** — `npm test && npm run lint && npx next typegen && npx tsc --noEmit` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "feat(kuliah): data layer & server actions"`

---

### Task 7: Semester + tab Kuliah + Hari ini

**Files:**
- Create: `src/components/kuliah/kuliah-tabs.tsx`, `src/components/kuliah/session-card.tsx`, `src/app/(app)/kuliah/semester/page.tsx`, `src/app/(app)/kuliah/semester/semester-form.tsx`
- Modify: `src/app/(app)/kuliah/page.tsx`

**Interfaces:**
- Produces: `KuliahTabs` (tautan *Hari ini* `/kuliah`, *Kalender* `/kuliah/kalender`, *Mata kuliah* `/kuliah/matkul`; tab aktif lewat `usePathname()` di dalam Suspense, pola sama dengan `bottom-nav.tsx`). `SessionCard({ session, course, showDate? })`: garis warna mata kuliah, nama, `Sesi N`, `formatTimeRange`, lokasi, topik (kalau ada), label *Batal* dan teks dicoret kalau dibatalkan, menaut ke `/kuliah/sesi/[id]`.

- [ ] **Step 1: Halaman Semester (`/kuliah/semester`)** — daftar semester (yang aktif diberi label *Aktif*, yang lain punya tombol *Jadikan aktif*), form tambah/edit: nama, tanggal mulai, tanggal selesai, daftar libur/ujian (tambah/hapus baris: mulai, selesai, label opsional).
- [ ] **Step 2: Hari ini (`/kuliah`)** — `PageHeader` "Kuliah" dengan tautan *Semester*, lalu `KuliahTabs`, lalu dua bagian *Hari ini* dan *Besok* dari `todayAndTomorrow(getSessionsInRange(today, besok), today)`. Kosong → "Tidak ada kuliah." Tanpa semester aktif → kartu ajakan "Buat semester dulu" ke `/kuliah/semester`.
- [ ] **Step 3: Verifikasi manual** — `npm run dev`, login, buat semester (misalnya `2026-09-07`–`2027-01-17` dengan libur UTS satu minggu). Expected: tersimpan dan berstatus *Aktif*; `/kuliah` menampilkan "Tidak ada kuliah." untuk hari ini dan besok.
- [ ] **Step 4: Tes + lint + tsc** → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(kuliah): semester, tab kuliah, hari ini & besok"`

---

### Task 8: Mata kuliah + jadwal mingguan + daftar sesi

**Files:**
- Create: `src/app/(app)/kuliah/matkul/page.tsx`, `src/app/(app)/kuliah/matkul/course-form.tsx`, `src/app/(app)/kuliah/matkul/[id]/page.tsx`, `src/components/kuliah/schedule-editor.tsx`, `tests/components/kuliah/schedule-editor.test.tsx`

**Interfaces:**
- Produces: `ScheduleEditor({ initial: ScheduleRow[]; onSave: (rows: ScheduleListValue) => Promise<{ ok: true; created: number; removed: number } | { ok: false; error: string }> })`. Setiap baris berlabel `Hari`, `Mulai`, `Selesai`, `Ruangan / online`, `Kelas`. Tombol `Tambah jadwal` (baris baru: Senin `08:00`–`09:40`), `Hapus jadwal` per baris, `Simpan jadwal`.

- [ ] **Step 1: Tulis tes komponen yang gagal**

```ts
it('jam selesai sebelum jam mulai → pesan, onSave tidak dipanggil', async () => { /* ubah Selesai ke 07:00 → 'Jam selesai harus setelah jam mulai' */ });
it('simpan mengirim baris yang dinormalkan', async () => {
  // initial kosong → Tambah jadwal → Ruangan '  ' → Simpan jadwal
  expect(onSave).toHaveBeenCalledWith([{ weekday: 1, startTime: '08:00', endTime: '09:40' }]);
});
it('setelah berhasil menampilkan jumlah sesi', async () => {
  onSave.mockResolvedValue({ ok: true, created: 14, removed: 0 });
  // … → findByText('Jadwal disimpan. 14 sesi baru dibuat.')
});
it('tanpa sesi baru atau terhapus → pesan singkat', async () => { /* { created: 0, removed: 0 } → 'Jadwal disimpan.' */ });
it('hapus jadwal menghapus barisnya', async () => { /* 2 baris → Hapus jadwal → tinggal 1 */ });
```
Pesan sukses: `Jadwal disimpan.`, ditambah ` ${created} sesi baru dibuat.` kalau `created > 0` dan ` ${removed} sesi akan datang dihapus.` kalau `removed > 0`.

- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasikan `ScheduleEditor`** (validasi dengan `scheduleListSchema` sebelum memanggil `onSave`; tombol nonaktif saat menyimpan).
- [ ] **Step 4: Halaman Mata kuliah (`/kuliah/matkul`)** — daftar mata kuliah semester aktif (warna, nama, kode, ringkasan jadwal misalnya "Senin 09.00–10.40"), form tambah (`Nama`, `Kode (opsional)`, `Dosen (opsional)`, `Warna` dari `COURSE_COLORS`, default warna pertama yang belum dipakai). Setelah dibuat → `router.push('/kuliah/matkul/<id>')`.
- [ ] **Step 5: Detail mata kuliah (`/kuliah/matkul/[id]`)** — header berwarna mata kuliah, lalu tab lewat `?tab=sesi|jadwal|dokumen|info` (default `sesi`, nilai lain → `sesi`):
  - *Sesi*: daftar sesi (urut tanggal lalu jam) dengan nomor, tanggal, topik, ikon foto + jumlah, ikon catatan, label *Batal*, sorotan *Hari ini*; di bawahnya form *Tambah sesi* (Nomor default `nextSessionNumber`, Tanggal, Mulai, Selesai, Ruangan).
  - *Jadwal*: `ScheduleEditor`.
  - *Dokumen*: diisi di Task 11 (sementara "Belum ada dokumen.").
  - *Info*: form edit (`course-form.tsx` yang sama, mode edit).
- [ ] **Step 6: Jalankan tes** — PASS.
- [ ] **Step 7: Verifikasi manual** — buat "Algoritma" dengan jadwal Senin 09.00–10.40. Expected: sesi Senin di seluruh semester kecuali minggu libur, bernomor 1, 2, 3…; `/kuliah` menampilkannya di hari Senin.
- [ ] **Step 8: Commit** — `git commit -m "feat(kuliah): mata kuliah, jadwal mingguan, sesi otomatis"`

---

### Task 9: Halaman sesi + catatan yang tersimpan otomatis

**Files:**
- Create: `src/app/(app)/kuliah/sesi/[id]/page.tsx`, `src/app/(app)/kuliah/sesi/[id]/session-form.tsx`, `src/components/kuliah/use-autosave.ts`, `src/components/kuliah/notes-editor.tsx`, `tests/components/kuliah/notes-editor.test.tsx`
- Modify: `package.json` (`npm i react-markdown`)

**Interfaces:**
- Produces:
```ts
useAutosave<T>(value: T, save: (v: T) => Promise<{ ok: boolean }>, delayMs = 800):
  { status: 'idle' | 'saving' | 'saved' | 'error'; flush: () => void }
NotesEditor({ initial: string; onSave: (notes: string) => Promise<{ ok: boolean }> })
```
`NotesEditor`: `textarea` berlabel `Catatan`, tombol `Judul` (awalan `## ` di baris), `Daftar` (awalan `- `), `Tebal` (bungkus pilihan dengan `**`), tab `Tulis`/`Lihat`. Tampilan *Lihat* memakai `react-markdown` dengan `allowedElements={['p','h1','h2','h3','ul','ol','li','strong','em','br']}` dan `unwrapDisallowed`. Status: `Menyimpan…` / `Tersimpan` / `Gagal menyimpan`.

- [ ] **Step 1: Tulis tes yang gagal** (pakai `vi.useFakeTimers({ shouldAdvanceTime: true })`)

```ts
it('menyimpan sekali setelah berhenti mengetik 800 ms', async () => { /* ketik 'Rekursi' → advance 799 → 0 panggilan → advance 1 → 1 panggilan dengan 'Rekursi' → 'Tersimpan' */ });
it('blur langsung menyimpan', async () => { /* ketik lalu tab keluar → onSave dipanggil tanpa menunggu */ });
it('tidak menyimpan kalau isinya tidak berubah', async () => { /* render → advance 2000 → 0 panggilan */ });
it('Tebal membungkus teks terpilih', async () => { /* 'halo' terpilih → Tebal → '**halo**' */ });
it('gagal → status Gagal menyimpan', async () => { /* onSave → { ok: false } */ });
```

- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasikan `useAutosave` dan `NotesEditor`.**
- [ ] **Step 4: Halaman sesi (`/kuliah/sesi/[id]`)** — `PageHeader` "Sesi N" (kembali ke mata kuliahnya), nama mata kuliah + tanggal + jam + lokasi, kolom `Topik / materi` (autosave via `saveSessionContent`), `NotesEditor`, tautan *Sesi sebelumnya* (kalau ada), form *Ubah jadwal sesi ini* (`updateSession`), dan tombol `Batalkan sesi` / `Aktifkan lagi`. Foto ditambah di Task 10.
- [ ] **Step 5: Jalankan tes** — PASS.
- [ ] **Step 6: Verifikasi manual** — isi topik dan catatan, reload: tersimpan. Geser satu sesi ke hari lain: sesi lain tidak berubah. Ubah jadwal mingguan: sesi yang berisi tetap ada.
- [ ] **Step 7: Commit** — `git commit -m "feat(kuliah): halaman sesi, catatan tersimpan otomatis"`

---

### Task 10: Foto papan tulis

**Files:**
- Create: `src/components/kuliah/photo-uploader.tsx`, `src/components/kuliah/photo-gallery.tsx`
- Modify: `src/app/(app)/kuliah/sesi/[id]/page.tsx`

**Interfaces:**
- Consumes: `compressImage`, `photoPath`, `storageStatus` (Task 5); `addSessionPhoto`, `deleteSessionPhoto`, `getUserId`, `getStorageUsage` (Task 6); klien browser `createClient` dari `src/lib/supabase/client.ts`.
- Produces: `PhotoUploader({ userId, sessionId, storageFull: boolean })` dengan dua tombol: `Ambil foto` (`<input type="file" accept="image/*" capture="environment">`) dan `Pilih dari galeri` (`accept="image/*" multiple`). `PhotoGallery({ photos })`: grid thumbnail; ketuk → `Dialog` berisi foto ukuran penuh dan tombol `Hapus foto`.

- [ ] **Step 1: Implementasikan.** Alur per file, berurutan: `compressImage` → `fileId = crypto.randomUUID()` → `storage.from('kuliah').upload(photoPath(...), blob, { contentType: 'image/jpeg' })` → `addSessionPhoto`. Kalau `addSessionPhoto` gagal, hapus objek yang barusan diunggah. Tampilkan `Mengunggah 2 dari 3…`, lalu `router.refresh()`. `storageFull` → tombol nonaktif dengan teks `Penyimpanan penuh`. Gambar memakai `<img>` biasa (signed URL), dengan komentar eslint-disable `@next/next/no-img-element` beserta alasannya.
- [ ] **Step 2: Tes + lint + tsc** → PASS.
- [ ] **Step 3: Verifikasi manual (👤 PEMILIK di HP atau laptop)** — unggah foto kamera besar. Expected: foto tampil, dan di Supabase Storage ukurannya ≤ 1600 px dengan bobot ratusan KB. Hapus foto: hilang dari halaman dan dari Storage.
- [ ] **Step 4: Commit** — `git commit -m "feat(kuliah): foto papan tulis (kompres, unggah, perbesar, hapus)"`

---

### Task 11: Dokumen per mata kuliah + penyimpanan terpakai

**Files:**
- Create: `src/components/kuliah/document-list.tsx`, `src/components/kuliah/storage-meter.tsx`
- Modify: `src/app/(app)/kuliah/matkul/[id]/page.tsx` (isi tab *Dokumen*), `src/app/(app)/pengaturan/page.tsx`

**Interfaces:**
- Produces: `DocumentList({ userId, courseId, documents, storageFull })`: form `Judul dokumen` + pilih file (`validateDocumentFile` sebelum unggah) + `Unggah`; daftar dengan judul, nama file, ukuran (`formatBytes`), tautan `Buka` (url) dan `Unduh` (downloadUrl), `Hapus` (dengan `AlertDialog` "Hapus dokumen ini?"). `StorageMeter({ usedBytes })`: "Terpakai X dari 1 GB" dengan bilah; kalau `warn` → teks `Penyimpanan hampir penuh. Hapus foto atau dokumen yang tidak perlu.`

- [ ] **Step 1: Implementasikan** (alur unggah sama dengan Task 10, memakai `documentPath`, `contentType = file.type || 'application/octet-stream'`).
- [ ] **Step 2: Pengaturan** — tambah bagian *Penyimpanan* dengan `StorageMeter`. Tampilkan juga `StorageMeter` di atas form unggah kalau `warn`.
- [ ] **Step 3: Tes + lint + tsc** → PASS.
- [ ] **Step 4: Verifikasi manual** — unggah PDF kecil: bisa dibuka dan diunduh dengan nama aslinya. File > 10 MB: ditolak dengan `Ukuran file maksimal 10 MB` sebelum unggah. Angka di Pengaturan naik sesuai ukuran.
- [ ] **Step 5: Commit** — `git commit -m "feat(kuliah): dokumen mata kuliah, info penyimpanan"`

---

### Task 12: Kalender minggu & bulan

**Files:**
- Create: `src/app/(app)/kuliah/kalender/page.tsx`

**Interfaces:**
- Consumes: `startOfWeek`, `addDays`, `monthGrid` (Task 2), `getSessionsInRange` (Task 6), `SessionCard` (Task 7).

- [ ] **Step 1: Implementasikan.** Query `?tampilan=minggu|bulan` (default `minggu`), `?tanggal=YYYY-MM-DD` (default hari ini WIB; tanggal tidak valid → hari ini).
  - *Minggu*: tujuh hari Senin–Minggu dari `startOfWeek(tanggal)`. Di HP berupa daftar per hari, di ≥ 768px berupa 7 kolom. Hari ini disorot. Hari kosong → "—". Tombol minggu sebelumnya/berikutnya dan `Minggu ini`.
  - *Bulan*: `monthGrid`, tiap sel berisi nomor tanggal dan maksimal 3 titik berwarna mata kuliah (+n kalau lebih). Tanggal di luar bulan diredupkan. Ketuk sel → tampilan minggu untuk tanggal itu.
  - Sesi batal tidak dihitung sebagai titik di tampilan bulan.
- [ ] **Step 2: Tes + lint + tsc** → PASS.
- [ ] **Step 3: Verifikasi manual** — minggu UTS kosong; warna sesuai mata kuliah; pindah minggu/bulan benar melewati pergantian tahun (Desember → Januari).
- [ ] **Step 4: Commit** — `git commit -m "feat(kuliah): kalender minggu & bulan"`

---

### Task 13: Pemeriksaan akhir

- [ ] **Step 1: Semua pemeriksaan otomatis**

Run: `npm test && npm run lint && npx next typegen && npx tsc --noEmit && npx next build`
Expected: semua lolos; build menampilkan rute `/kuliah`, `/kuliah/semester`, `/kuliah/kalender`, `/kuliah/matkul`, `/kuliah/matkul/[id]`, `/kuliah/sesi/[id]` tanpa error; log `npm run dev` bersih saat membuka semua halaman Kuliah.

- [ ] **Step 2: Uji keamanan (👤 PEMILIK)** — salin signed URL satu foto, tunggu lebih dari 1 jam atau ubah tokennya: tidak bisa dibuka. Buka URL `.../storage/v1/object/public/kuliah/...`: ditolak (bucket privat).
- [ ] **Step 3: 👤 PEMILIK menyetujui push** — `git push origin main`.
