# Tugas & Ujian Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Daftar tugas dan ujian per mata kuliah, tampil di tab Tugas, Beranda, dan Kalender.

**Architecture:** Tabel `tasks`; fungsi murni di `src/lib/kuliah/tasks.ts`; kueri dan server action mengikuti `src/lib/kuliah/{queries,actions}.ts`; `TaskItem` (client, centang optimistis) dipakai di tab Tugas dan Beranda; `TaskChip` di Kalender.

**Tech Stack:** Next.js 16.5.1 (cacheComponents), React 19.3, Supabase, zod, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-16-pocketbook-tugas-ujian-design.md`

## Global Constraints
- Teks antarmuka berbahasa Indonesia; jangan jalankan prettier; zona waktu Asia/Jakarta.
- Migrasi hanya menambah; tabel dan data lama tidak diubah.
- `docs/superpowers/specs/2026-12-13-pocketbook-design.md` memakai CRLF; pertahankan.

## Review Focus
- Tiga tugas terlambat dan ujian besok: ujian tetap tampil di Beranda.
- Tugas diubah menjadi ujian setelah dicentang: tanda selesai ikut dibuang.
- Belum ada mata kuliah: form mengarahkan ke Matkul, bukan pilihan kosong.
- Form Tambah dibuka lagi setelah menyimpan: kosong, tidak membuat tugas ganda.
- Mata kuliah dari semester lama: tetap terpilih saat tugasnya diubah.

---

### Task 1: Tabel `tasks`
- Create: `supabase/migrations/<timestamp>_tasks.sql`; generate `src/lib/supabase/database.types.ts`.
- [ ] `npx supabase db push --remote --dry-run` → hanya migrasi tasks. Terapkan. Cek RLS aktif dan policy ada. `npx tsc --noEmit` → 0. Commit `feat(kuliah): tabel tugas dan ujian`.

### Task 2: Aturan
- Create: `src/lib/kuliah/tasks.ts`; Modify: `types.ts`. Test: `tests/lib/kuliah/tasks.test.ts`.
- Produces: `TaskRow { id; course_id; kind; title; due_on; due_time; location; notes; done_at }`; `taskDone(t, today)`; `groupTasks(tasks, today): { overdue; soon; later; done }`; `homeTasks(tasks, today, max = 3)`; `dueLabel(t, today): string`; `taskDates(tasks): Map<string, number>`.
- [ ] Tes gagal → implementasi → lolos → commit `feat(kuliah): aturan tugas dan ujian`.

### Task 3: Skema, kueri, aksi
- Modify: `schemas.ts` (`taskInputSchema`), `queries.ts` (`getTasks`, `getUpcomingTasks`, `getTasksInRange`, `getTask`), `actions.ts` (`createTask`, `updateTask`, `setTaskDone`, `deleteTask`). Test: `tests/lib/kuliah/schemas.test.ts`, `tests/lib/kuliah/task-actions.test.ts`.
- [ ] Tes gagal → implementasi → lolos → commit `feat(kuliah): simpan tugas dan ujian`.

### Task 4: Halaman Tugas
- Create: `src/components/kuliah/task-item.tsx`, `task-form.tsx`, `src/app/(app)/kuliah/tugas/{page,baru/page,[id]/page,[id]/edit-task}.tsx`; Modify: `kuliah-tabs.tsx`. Test: `tests/components/kuliah/task-item.test.tsx`, `task-form.test.tsx`.
- [ ] Tes gagal → implementasi → lolos → commit `feat(kuliah): tab Tugas`.

### Task 5: Beranda dan Kalender
- Create: `src/components/home/task-summary.tsx`, `src/components/kuliah/task-chip.tsx`; Modify: `src/app/(app)/page.tsx`, `kalender/page.tsx`, spesifikasi utama. Test: `tests/components/home/task-summary.test.tsx`, `tests/components/kuliah/task-chip.test.tsx`.
- [ ] Tes gagal → implementasi → lolos → commit `feat: tugas dan ujian di Beranda dan Kalender`.

## Verifikasi akhir
- `npm test`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npx next build` → exit 0.
- Pane 375px dengan data contoh sementara; data pemilik tidak diubah.
