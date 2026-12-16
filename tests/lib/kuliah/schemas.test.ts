import type { z } from 'zod';
import {
  COURSE_COLORS, courseInputSchema, documentInputSchema, photoInputSchema, scheduleListSchema,
  semesterInputSchema, sessionContentSchema, sessionEditSchema, taskInputSchema,
} from '@/lib/kuliah/schemas';
import { MAX_DOCUMENT_BYTES } from '@/lib/kuliah/storage';

function err(schema: z.ZodType, input: unknown): string | null {
  const r = schema.safeParse(input);
  return r.success ? null : r.error.issues[0].message;
}

const sem = { name: 'Ganjil 2026/2027', startsOn: '2026-09-07', endsOn: '2027-01-15', breaks: [] };

describe('semesterInputSchema', () => {
  it('semester valid lolos', () => expect(err(semesterInputSchema, sem)).toBeNull());
  it('tanggal selesai sebelum mulai ditolak', () =>
    expect(err(semesterInputSchema, { ...sem, endsOn: '2026-09-01' })).toBe('Tanggal selesai harus setelah tanggal mulai'));
  it('minggu libur di luar semester ditolak', () =>
    expect(err(semesterInputSchema, { ...sem, breaks: [{ startsOn: '2027-02-01', endsOn: '2027-02-07' }] }))
      .toBe('Minggu libur harus di dalam rentang semester'));
  it('label libur kosong menjadi undefined', () => {
    const v = semesterInputSchema.parse({ ...sem, breaks: [{ startsOn: '2026-10-19', endsOn: '2026-10-25', label: ' ' }] });
    expect(v.breaks[0].label).toBeUndefined();
  });
});

describe('scheduleListSchema', () => {
  it('jam selesai sebelum mulai ditolak', () =>
    expect(err(scheduleListSchema, [{ weekday: 1, startTime: '10:00', endTime: '09:00' }])).toBe('Jam selesai harus setelah jam mulai'));
  it('hari di luar 1..7 ditolak', () =>
    expect(err(scheduleListSchema, [{ weekday: 8, startTime: '09:00', endTime: '10:00' }])).toBe('Pilih hari'));
  it('semua jadwal boleh dihapus', () => expect(scheduleListSchema.safeParse([]).success).toBe(true));
  it('lokasi kosong menjadi undefined', () =>
    expect(scheduleListSchema.parse([{ weekday: 1, startTime: '09:00', endTime: '10:40', location: '  ' }])[0].location).toBeUndefined());
});

describe('courseInputSchema', () => {
  it('nama kosong ditolak', () =>
    expect(err(courseInputSchema, { name: '   ', color: '#5b7a34' })).toBe('Nama mata kuliah wajib diisi'));
  it('kode kosong menjadi undefined', () =>
    expect(courseInputSchema.parse({ name: 'Algoritma', code: '  ', color: '#5b7a34' }).code).toBeUndefined());
  it('semua warna bawaan lolos', () =>
    expect(COURSE_COLORS.every((color) => courseInputSchema.safeParse({ name: 'A', color }).success)).toBe(true));
});

describe('sesi, foto, dokumen', () => {
  it('sesi digeser valid lolos', () =>
    expect(err(sessionEditSchema, { number: 3, occursOn: '2026-09-22', startTime: '13:00', endTime: '14:40' })).toBeNull());
  it('catatan terlalu panjang ditolak', () =>
    expect(sessionContentSchema.safeParse({ notes: 'a'.repeat(20001) }).success).toBe(false));
  it('foto ukuran 0 ditolak', () =>
    expect(photoInputSchema.safeParse({ path: 'u/s/p.jpg', sizeBytes: 0, width: 10, height: 10 }).success).toBe(false));
  it('dokumen lebih dari batas ditolak', () =>
    expect(documentInputSchema.safeParse({
      title: 'Silabus', path: 'u/c/a.pdf', fileName: 'a.pdf', mimeType: 'application/pdf', sizeBytes: MAX_DOCUMENT_BYTES + 1,
    }).success).toBe(false));
});

describe('taskInputSchema', () => {
  const base = { courseId: '11111111-1111-4111-8111-111111111111', kind: 'ujian', title: 'UTS', dueOn: '2026-12-18' };
  const error = (o: object) => taskInputSchema.safeParse({ ...base, ...o }).error?.issues[0]?.message;

  it('jam, ruang, dan catatan boleh kosong', () => {
    expect(taskInputSchema.parse({ ...base, dueTime: '', location: ' ', notes: '' })).toEqual(base);
  });

  it('ruang hanya disimpan untuk ujian', () => {
    expect(taskInputSchema.parse({ ...base, location: 'R.401' })).toMatchObject({ location: 'R.401' });
    expect(taskInputSchema.parse({ ...base, kind: 'tugas', location: 'R.401' }).location).toBeUndefined();
  });

  it('pesan galat yang jelas', () => {
    expect(error({ courseId: '' })).toBe('Pilih mata kuliah');
    expect(error({ title: '  ' })).toBe('Judul wajib diisi');
    expect(error({ title: 'x'.repeat(81) })).toBe('Judul maksimal 80 karakter');
    expect(error({ dueOn: '' })).toBe('Tanggal tidak valid');
    expect(error({ dueTime: '25:00' })).toBe('Jam tidak valid');
    expect(error({ kind: 'kuis' })).toBe('Pilih Tugas atau Ujian');
    expect(error({ notes: 'x'.repeat(501) })).toBe('Catatan maksimal 500 karakter');
  });
});
