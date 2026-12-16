import { z } from 'zod';
import { MAX_DOCUMENT_BYTES } from './storage';

/** Warna mata kuliah, selaras dengan palet krem + sage. */
export const COURSE_COLORS = ['#5b7a34', '#b0563a', '#48697d', '#a0703f', '#7a4e6b', '#2f7f78', '#b8902f', '#6b6f80'] as const;

const MSG = {
  date: 'Tanggal tidak valid',
  time: 'Jam tidak valid',
  endDate: 'Tanggal selesai harus setelah tanggal mulai',
  endTime: 'Jam selesai harus setelah jam mulai',
  breakRange: 'Minggu libur harus di dalam rentang semester',
  weekday: 'Pilih hari',
} as const;

/** Teks opsional: di-trim, kosong menjadi undefined. */
function optionalText(max: number, error: string) {
  return z.string().trim().max(max, { error }).transform((v) => v || undefined).optional();
}

const isoDate = z.iso.date({ error: MSG.date });
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: MSG.time });

const breakSchema = z
  .object({ startsOn: isoDate, endsOn: isoDate, label: optionalText(40, 'Label maksimal 40 karakter') })
  .refine((b) => b.endsOn >= b.startsOn, { error: MSG.endDate, path: ['endsOn'] });

export const semesterInputSchema = z
  .object({
    name: z.string().trim().min(1, { error: 'Nama semester wajib diisi' }).max(40, { error: 'Nama semester maksimal 40 karakter' }),
    startsOn: isoDate,
    endsOn: isoDate,
    breaks: z.array(breakSchema).max(10, { error: 'Maksimal 10 minggu libur' }),
  })
  .superRefine((s, ctx) => {
    if (s.endsOn < s.startsOn) {
      ctx.addIssue({ code: 'custom', message: MSG.endDate, path: ['endsOn'] });
      return;
    }
    s.breaks.forEach((b, i) => {
      if (b.startsOn < s.startsOn || b.endsOn > s.endsOn) {
        ctx.addIssue({ code: 'custom', message: MSG.breakRange, path: ['breaks', i] });
      }
    });
  });

export type SemesterInputValue = z.input<typeof semesterInputSchema>;
export type SemesterInput = z.output<typeof semesterInputSchema>;

export const courseInputSchema = z.object({
  name: z.string().trim().min(1, { error: 'Nama mata kuliah wajib diisi' }).max(60, { error: 'Nama mata kuliah maksimal 60 karakter' }),
  code: optionalText(20, 'Kode maksimal 20 karakter'),
  lecturer: optionalText(60, 'Nama dosen maksimal 60 karakter'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, { error: 'Pilih warna' }),
});

export type CourseInput = z.output<typeof courseInputSchema>;

const scheduleItemSchema = z
  .object({
    id: z.uuid().optional(),
    weekday: z.number({ error: MSG.weekday }).int({ error: MSG.weekday }).min(1, { error: MSG.weekday }).max(7, { error: MSG.weekday }),
    startTime: clock,
    endTime: clock,
    location: optionalText(60, 'Ruangan maksimal 60 karakter'),
    classCode: optionalText(20, 'Kode kelas maksimal 20 karakter'),
  })
  .refine((s) => s.endTime > s.startTime, { error: MSG.endTime, path: ['endTime'] });

/** Daftar jadwal mingguan satu mata kuliah. Kosong boleh (semua jadwal dihapus). */
export const scheduleListSchema = z.array(scheduleItemSchema).max(7, { error: 'Maksimal 7 jadwal' });

export type ScheduleListValue = z.output<typeof scheduleListSchema>;

/** Sesi digeser / diubah manual. */
export const sessionEditSchema = z
  .object({
    number: z.number({ error: 'Nomor sesi 1–99' }).int({ error: 'Nomor sesi 1–99' }).min(1, { error: 'Nomor sesi 1–99' }).max(99, { error: 'Nomor sesi 1–99' }),
    occursOn: isoDate,
    startTime: clock,
    endTime: clock,
    location: optionalText(60, 'Ruangan maksimal 60 karakter'),
  })
  .refine((s) => s.endTime > s.startTime, { error: MSG.endTime, path: ['endTime'] });

export type SessionEditInput = z.output<typeof sessionEditSchema>;

/** Isi sesi. Catatan tidak di-trim (markdown), hanya dianggap kosong kalau isinya spasi saja. */
export const sessionContentSchema = z.object({
  topic: optionalText(120, 'Topik maksimal 120 karakter'),
  notes: z
    .string()
    .max(20000, { error: 'Catatan maksimal 20.000 karakter' })
    .transform((v) => (v.trim() ? v : undefined))
    .optional(),
});

export type SessionContentInput = z.output<typeof sessionContentSchema>;

const positiveInt = (error: string) => z.number({ error }).int({ error }).positive({ error });

export const photoInputSchema = z.object({
  path: z.string().min(1),
  sizeBytes: positiveInt('Ukuran foto tidak valid'),
  width: positiveInt('Ukuran foto tidak valid'),
  height: positiveInt('Ukuran foto tidak valid'),
});

export type PhotoInput = z.output<typeof photoInputSchema>;

export const documentInputSchema = z.object({
  title: z.string().trim().min(1, { error: 'Judul dokumen wajib diisi' }).max(80, { error: 'Judul dokumen maksimal 80 karakter' }),
  path: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: positiveInt('Ukuran dokumen tidak valid').max(MAX_DOCUMENT_BYTES, { error: 'Ukuran dokumen maksimal 10 MB' }),
});

export type DocumentInput = z.output<typeof documentInputSchema>;

/** Tugas atau ujian satu mata kuliah. Ruang hanya dipakai ujian. */
export const taskInputSchema = z
  .object({
    courseId: z.uuid({ error: 'Pilih mata kuliah' }),
    kind: z.enum(['tugas', 'ujian'], { error: 'Pilih Tugas atau Ujian' }),
    title: z.string().trim().min(1, { error: 'Judul wajib diisi' }).max(80, { error: 'Judul maksimal 80 karakter' }),
    dueOn: isoDate,
    /** Kosong = tanpa jam. */
    dueTime: z.union([z.literal(''), clock], { error: MSG.time }).transform((v) => v || undefined).optional(),
    location: optionalText(60, 'Ruangan maksimal 60 karakter'),
    notes: optionalText(500, 'Catatan maksimal 500 karakter'),
  })
  .transform((t) => (t.kind === 'ujian' ? t : { ...t, location: undefined }));

export type TaskInputValue = z.input<typeof taskInputSchema>;
export type TaskInput = z.output<typeof taskInputSchema>;
