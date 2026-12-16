'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import { refresh, revalidatePath } from 'next/cache';
import type { ZodType } from 'zod';
import type { ActionResult } from '@/lib/action-result';
import { todayJakarta } from '@/lib/dates';
import { isUuid } from '@/lib/ids';
import type { Database } from '@/lib/supabase/database.types';
import { createClient } from '@/lib/supabase/server';
import { SESSION_COLUMNS, toSessionRow } from './rows';
import {
  courseInputSchema,
  documentInputSchema,
  photoInputSchema,
  scheduleListSchema,
  semesterInputSchema,
  sessionContentSchema,
  sessionEditSchema,
  taskInputSchema,
  type SemesterInput,
  type TaskInput,
} from './schemas';
import { planScheduleChange } from './sessions';
import { STORAGE_BUCKET, isOwnedPath } from './storage';

type Db = SupabaseClient<Database>;
type Fail = { ok: false; error: string };

const SAVE_FAILED = 'Gagal menyimpan, coba lagi.';
const NOT_FOUND = 'Data tidak ditemukan.';
const SESSION_EXPIRED = 'Sesi berakhir. Silakan masuk lagi.';
const INVALID_FILE = 'File tidak valid';

type Parsed<T> = { ok: true; data: T } | Fail;

function parse<T>(schema: ZodType<T>, input: unknown): Parsed<T> {
  const r = schema.safeParse(input);
  return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues[0]?.message ?? 'Input tidak valid' };
}

function dbError(context: string, error: unknown): Fail {
  console.error(`[kuliah/actions] ${context}`, error);
  return { ok: false, error: SAVE_FAILED };
}

function revalidate() {
  // Hari ini, kalender, mata kuliah, dan sesi semuanya membaca data yang sama.
  revalidatePath('/', 'layout');
}

function done(): ActionResult {
  revalidate();
  return { ok: true };
}

/** Klien Supabase + id user yang login (RLS tetap jadi penjaga utama). */
async function authed(): Promise<{ supabase: Db; userId: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  return typeof sub === 'string' ? { supabase, userId: sub } : null;
}

/** RLS menyembunyikan baris milik orang lain, jadi "tidak ditemukan" juga berarti "bukan milikmu". */
async function exists(supabase: Db, table: 'semesters' | 'courses' | 'class_sessions', id: string): Promise<boolean> {
  const { data, error } = await supabase.from(table).select('id').eq('id', id).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

/**
 * Samakan sesi satu mata kuliah dengan jadwal dan semesternya saat ini.
 * Hanya sesi otomatis yang akan datang, belum diubah, dan masih kosong yang bisa diganti.
 */
async function replanCourse(supabase: Db, courseId: string, today: string): Promise<{ created: number; removed: number }> {
  const course = await supabase.from('courses').select('semester_id').eq('id', courseId).single();
  if (course.error) throw course.error;
  const semesterId = course.data.semester_id;

  const [semester, breaks, schedules, sessions] = await Promise.all([
    supabase.from('semesters').select('starts_on, ends_on').eq('id', semesterId).single(),
    supabase.from('semester_breaks').select('starts_on, ends_on').eq('semester_id', semesterId),
    supabase.from('course_schedules').select('id, weekday, start_time, end_time, location').eq('course_id', courseId),
    supabase.from('class_sessions').select(SESSION_COLUMNS).eq('course_id', courseId),
  ]);
  if (semester.error) throw semester.error;
  if (breaks.error) throw breaks.error;
  if (schedules.error) throw schedules.error;
  if (sessions.error) throw sessions.error;

  const sessionIds = sessions.data.map((s) => s.id);
  let photoSessionIds = new Set<string>();
  if (sessionIds.length > 0) {
    const photos = await supabase.from('session_photos').select('session_id').in('session_id', sessionIds);
    if (photos.error) throw photos.error;
    photoSessionIds = new Set(photos.data.map((p) => p.session_id));
  }

  const plan = planScheduleChange({
    courseId,
    range: { ...semester.data, breaks: breaks.data },
    schedules: schedules.data,
    existing: sessions.data.map(toSessionRow),
    photoSessionIds,
    today,
  });

  if (plan.deleteIds.length > 0) {
    const r = await supabase.from('class_sessions').delete().in('id', plan.deleteIds);
    if (r.error) throw r.error;
  }
  for (const u of plan.update) {
    const r = await supabase
      .from('class_sessions')
      .update({ start_time: u.start_time, end_time: u.end_time, location: u.location })
      .eq('id', u.id);
    if (r.error) throw r.error;
  }
  if (plan.create.length > 0) {
    const r = await supabase.from('class_sessions').insert(
      plan.create.map((c) => ({
        course_id: c.course_id,
        schedule_id: c.schedule_id,
        number: c.number,
        occurs_on: c.occurs_on,
        // Tanggal asli dari jadwal; tidak ikut berubah saat sesi digeser (lihat planScheduleChange).
        planned_on: c.occurs_on,
        start_time: c.start_time,
        end_time: c.end_time,
        location: c.location,
        source: c.source,
      })),
    );
    if (r.error) throw r.error;
  }
  return { created: plan.create.length, removed: plan.deleteIds.length };
}

function breakRows(semesterId: string, s: SemesterInput) {
  return s.breaks.map((b) => ({ semester_id: semesterId, starts_on: b.startsOn, ends_on: b.endsOn, label: b.label ?? null }));
}

// ===== Semester =====

/** Semester pertama otomatis menjadi semester aktif. */
export async function createSemester(input: unknown): Promise<ActionResult> {
  const parsed = parse(semesterInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;
  const s = parsed.data;

  try {
    const count = await supabase.from('semesters').select('id', { count: 'exact', head: true });
    if (count.error) return dbError('createSemester count', count.error);

    const inserted = await supabase
      .from('semesters')
      .insert({ name: s.name, starts_on: s.startsOn, ends_on: s.endsOn, is_active: (count.count ?? 0) === 0 })
      .select('id')
      .single();
    if (inserted.error) return dbError('createSemester', inserted.error);

    if (s.breaks.length > 0) {
      const b = await supabase.from('semester_breaks').insert(breakRows(inserted.data.id, s));
      if (b.error) {
        await supabase.from('semesters').delete().eq('id', inserted.data.id);
        return dbError('createSemester breaks', b.error);
      }
    }
  } catch (error) {
    return dbError('createSemester', error);
  }
  return done();
}

/** Ganti nama/tanggal dan semua minggu libur, lalu samakan sesi tiap mata kuliahnya. */
export async function updateSemester(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(semesterInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;
  const s = parsed.data;

  try {
    const updated = await supabase
      .from('semesters')
      .update({ name: s.name, starts_on: s.startsOn, ends_on: s.endsOn })
      .eq('id', id)
      .select('id');
    if (updated.error) return dbError('updateSemester', updated.error);
    if (updated.data.length === 0) return { ok: false, error: NOT_FOUND };

    const removed = await supabase.from('semester_breaks').delete().eq('semester_id', id);
    if (removed.error) return dbError('updateSemester remove breaks', removed.error);
    if (s.breaks.length > 0) {
      const b = await supabase.from('semester_breaks').insert(breakRows(id, s));
      if (b.error) return dbError('updateSemester breaks', b.error);
    }

    const courses = await supabase.from('courses').select('id').eq('semester_id', id);
    if (courses.error) return dbError('updateSemester courses', courses.error);
    const today = todayJakarta();
    for (const c of courses.data) await replanCourse(supabase, c.id, today);
  } catch (error) {
    return dbError('updateSemester', error);
  }
  return done();
}

export async function setActiveSemester(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;

  try {
    if (!(await exists(supabase, 'semesters', id))) return { ok: false, error: NOT_FOUND };
    // Matikan dulu yang aktif: index unik hanya mengizinkan satu semester aktif.
    const off = await supabase.from('semesters').update({ is_active: false }).eq('is_active', true);
    if (off.error) return dbError('setActiveSemester off', off.error);
    const on = await supabase.from('semesters').update({ is_active: true }).eq('id', id);
    if (on.error) return dbError('setActiveSemester on', on.error);
  } catch (error) {
    return dbError('setActiveSemester', error);
  }
  return done();
}

// ===== Mata kuliah =====

/** Mata kuliah baru masuk ke semester aktif. */
export async function createCourse(input: unknown): Promise<{ ok: true; id: string } | Fail> {
  const parsed = parse(courseInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;
  const c = parsed.data;

  const active = await supabase.from('semesters').select('id').eq('is_active', true).maybeSingle();
  if (active.error) return dbError('createCourse semester', active.error);
  if (!active.data) return { ok: false, error: 'Buat semester dulu' };

  const inserted = await supabase
    .from('courses')
    .insert({ semester_id: active.data.id, name: c.name, code: c.code ?? null, lecturer: c.lecturer ?? null, color: c.color })
    .select('id')
    .single();
  if (inserted.error) return dbError('createCourse', inserted.error);
  revalidate();
  return { ok: true, id: inserted.data.id };
}

export async function updateCourse(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(courseInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const c = parsed.data;

  const { data, error } = await auth.supabase
    .from('courses')
    .update({ name: c.name, code: c.code ?? null, lecturer: c.lecturer ?? null, color: c.color })
    .eq('id', id)
    .select('id');
  if (error) return dbError('updateCourse', error);
  if (data.length === 0) return { ok: false, error: NOT_FOUND };
  return done();
}

/**
 * Simpan seluruh jadwal mingguan satu mata kuliah: hapus yang tidak ada di input,
 * ubah yang punya id, sisipkan yang baru, lalu samakan sesinya.
 */
export async function saveSchedules(
  courseId: string,
  input: unknown,
): Promise<{ ok: true; created: number; removed: number } | Fail> {
  if (!isUuid(courseId)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(scheduleListSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;

  try {
    if (!(await exists(supabase, 'courses', courseId))) return { ok: false, error: NOT_FOUND };
    const current = await supabase.from('course_schedules').select('id').eq('course_id', courseId);
    if (current.error) return dbError('saveSchedules read', current.error);

    const currentIds = new Set(current.data.map((r) => r.id));
    const keptIds = new Set(parsed.data.flatMap((s) => (s.id && currentIds.has(s.id) ? [s.id] : [])));
    const removeIds = [...currentIds].filter((id) => !keptIds.has(id));

    // Sesi dari jadwal yang dihapus menjadi schedule_id = null (on delete set null).
    if (removeIds.length > 0) {
      const r = await supabase.from('course_schedules').delete().in('id', removeIds);
      if (r.error) return dbError('saveSchedules delete', r.error);
    }

    const toRow = (s: (typeof parsed.data)[number]) => ({
      weekday: s.weekday,
      start_time: s.startTime,
      end_time: s.endTime,
      location: s.location ?? null,
      class_code: s.classCode ?? null,
    });
    for (const s of parsed.data) {
      if (s.id && keptIds.has(s.id)) {
        const r = await supabase.from('course_schedules').update(toRow(s)).eq('id', s.id);
        if (r.error) return dbError('saveSchedules update', r.error);
      }
    }
    const fresh = parsed.data.filter((s) => !(s.id && keptIds.has(s.id)));
    if (fresh.length > 0) {
      const r = await supabase.from('course_schedules').insert(fresh.map((s) => ({ course_id: courseId, ...toRow(s) })));
      if (r.error) return dbError('saveSchedules insert', r.error);
    }

    const { created, removed } = await replanCourse(supabase, courseId, todayJakarta());
    revalidate();
    return { ok: true, created, removed };
  } catch (error) {
    return dbError('saveSchedules', error);
  }
}

// ===== Sesi =====

/** Ubah nomor/tanggal/jam/ruangan satu sesi. Sesi yang diubah tidak lagi diganti otomatis. */
export async function updateSession(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(sessionEditSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const s = parsed.data;

  const { data, error } = await auth.supabase
    .from('class_sessions')
    .update({
      number: s.number,
      occurs_on: s.occursOn,
      start_time: s.startTime,
      end_time: s.endTime,
      location: s.location ?? null,
      edited: true,
    })
    .eq('id', id)
    .select('id');
  if (error) return dbError('updateSession', error);
  if (data.length === 0) return { ok: false, error: NOT_FOUND };
  return done();
}

export async function setSessionCancelled(id: string, cancelled: boolean): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };

  const { data, error } = await auth.supabase
    .from('class_sessions')
    .update({ status: cancelled ? 'cancelled' : 'scheduled' })
    .eq('id', id)
    .select('id');
  if (error) return dbError('setSessionCancelled', error);
  if (data.length === 0) return { ok: false, error: NOT_FOUND };
  return done();
}

/** Sesi tambahan di luar jadwal (misalnya kelas pengganti). */
export async function createManualSession(courseId: string, input: unknown): Promise<{ ok: true; id: string } | Fail> {
  if (!isUuid(courseId)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(sessionEditSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;
  const s = parsed.data;

  try {
    if (!(await exists(supabase, 'courses', courseId))) return { ok: false, error: NOT_FOUND };
    const inserted = await supabase
      .from('class_sessions')
      .insert({
        course_id: courseId,
        number: s.number,
        occurs_on: s.occursOn,
        start_time: s.startTime,
        end_time: s.endTime,
        location: s.location ?? null,
        source: 'manual',
      })
      .select('id')
      .single();
    if (inserted.error) return dbError('createManualSession', inserted.error);
    revalidate();
    return { ok: true, id: inserted.data.id };
  } catch (error) {
    return dbError('createManualSession', error);
  }
}

/**
 * Topik & catatan (dipanggil berkala oleh autosave). Sengaja tanpa revalidatePath:
 * halaman tidak perlu dimuat ulang setiap kali catatan tersimpan saat mengetik.
 */
export async function saveSessionContent(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(sessionContentSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };

  const { data, error } = await auth.supabase
    .from('class_sessions')
    .update({ topic: parsed.data.topic ?? null, notes: parsed.data.notes ?? null })
    .eq('id', id)
    .select('id');
  if (error) return dbError('saveSessionContent', error);
  if (data.length === 0) return { ok: false, error: NOT_FOUND };
  return { ok: true };
}

/**
 * Dipanggil sekali saat pengguna meninggalkan area topik/catatan setelah ada yang tersimpan.
 * Membuang halaman yang disimpan untuk back/forward, supaya halaman sesi yang dibuka lagi tidak
 * memakai isi lama (lalu menimpa catatan baru saat diketik). Tidak dipanggil di setiap autosave
 * karena me-render ulang halaman sesi (dan menandatangani ulang URL foto).
 */
export async function refreshAfterContentSave(): Promise<void> {
  refresh();
}

// ===== File =====

async function removeObject(supabase: Db, path: string) {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  return error;
}

/** Catat foto yang sudah diunggah browser ke `<user>/foto/<sesi>/...`. */
export async function addSessionPhoto(sessionId: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(sessionId)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(photoInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase, userId } = auth;
  const p = parsed.data;
  if (!isOwnedPath(p.path, userId, 'foto', sessionId)) return { ok: false, error: INVALID_FILE };

  try {
    if (!(await exists(supabase, 'class_sessions', sessionId))) return { ok: false, error: NOT_FOUND };
    const { error } = await supabase
      .from('session_photos')
      .insert({ session_id: sessionId, storage_path: p.path, size_bytes: p.sizeBytes, width: p.width, height: p.height });
    if (error) {
      await removeObject(supabase, p.path);
      return dbError('addSessionPhoto', error);
    }
  } catch (error) {
    return dbError('addSessionPhoto', error);
  }
  return done();
}

export async function deleteSessionPhoto(photoId: string): Promise<ActionResult> {
  if (!isUuid(photoId)) return { ok: false, error: NOT_FOUND };
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;

  const row = await supabase.from('session_photos').select('storage_path').eq('id', photoId).maybeSingle();
  if (row.error) return dbError('deleteSessionPhoto read', row.error);
  if (!row.data) return { ok: false, error: NOT_FOUND };

  const storageError = await removeObject(supabase, row.data.storage_path);
  if (storageError) return dbError('deleteSessionPhoto storage', storageError);
  const { error } = await supabase.from('session_photos').delete().eq('id', photoId);
  if (error) return dbError('deleteSessionPhoto', error);
  return done();
}

/** Catat dokumen yang sudah diunggah browser ke `<user>/dokumen/<matkul>/...`. */
export async function addCourseDocument(courseId: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(courseId)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(documentInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase, userId } = auth;
  const d = parsed.data;
  if (!isOwnedPath(d.path, userId, 'dokumen', courseId)) return { ok: false, error: INVALID_FILE };

  try {
    if (!(await exists(supabase, 'courses', courseId))) return { ok: false, error: NOT_FOUND };
    const { error } = await supabase.from('course_documents').insert({
      course_id: courseId,
      title: d.title,
      file_name: d.fileName,
      mime_type: d.mimeType,
      storage_path: d.path,
      size_bytes: d.sizeBytes,
    });
    if (error) {
      await removeObject(supabase, d.path);
      return dbError('addCourseDocument', error);
    }
  } catch (error) {
    return dbError('addCourseDocument', error);
  }
  return done();
}

export async function deleteCourseDocument(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };
  const { supabase } = auth;

  const row = await supabase.from('course_documents').select('storage_path').eq('id', id).maybeSingle();
  if (row.error) return dbError('deleteCourseDocument read', row.error);
  if (!row.data) return { ok: false, error: NOT_FOUND };

  const storageError = await removeObject(supabase, row.data.storage_path);
  if (storageError) return dbError('deleteCourseDocument storage', storageError);
  const { error } = await supabase.from('course_documents').delete().eq('id', id);
  if (error) return dbError('deleteCourseDocument', error);
  return done();
}

// ===== Tugas & ujian =====

function taskColumns(t: TaskInput) {
  return {
    course_id: t.courseId,
    kind: t.kind,
    title: t.title,
    due_on: t.dueOn,
    due_time: t.dueTime ?? null,
    location: t.location ?? null,
    notes: t.notes ?? null,
  };
}

export async function createTask(input: unknown): Promise<ActionResult> {
  const parsed = parse(taskInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };

  try {
    if (!(await exists(auth.supabase, 'courses', parsed.data.courseId))) return { ok: false, error: NOT_FOUND };
    const { error } = await auth.supabase.from('tasks').insert(taskColumns(parsed.data));
    if (error) return dbError('createTask', error);
  } catch (error) {
    return dbError('createTask', error);
  }
  return done();
}

export async function updateTask(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(taskInputSchema, input);
  if (!parsed.ok) return parsed;
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };

  try {
    if (!(await exists(auth.supabase, 'courses', parsed.data.courseId))) return { ok: false, error: NOT_FOUND };
    const { data, error } = await auth.supabase
      .from('tasks')
      // Ujian tidak dicentang: tugas yang diubah menjadi ujian kehilangan tanda selesainya.
      .update({ ...taskColumns(parsed.data), ...(parsed.data.kind === 'ujian' ? { done_at: null } : {}) })
      .eq('id', id)
      .select('id');
    if (error) return dbError('updateTask', error);
    if (data.length === 0) return { ok: false, error: NOT_FOUND };
  } catch (error) {
    return dbError('updateTask', error);
  }
  return done();
}

/** Centang atau batalkan centang satu tugas (ujian selesai sendiri setelah harinya lewat). */
export async function setTaskDone(id: string, isDone: boolean): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };

  const { data, error } = await auth.supabase
    .from('tasks')
    .update({ done_at: isDone ? new Date().toISOString() : null })
    .eq('id', id)
    .eq('kind', 'tugas')
    .select('id');
  if (error) return dbError('setTaskDone', error);
  if (data.length === 0) return { ok: false, error: NOT_FOUND };
  return done();
}

export async function deleteTask(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const auth = await authed();
  if (!auth) return { ok: false, error: SESSION_EXPIRED };

  const { data, error } = await auth.supabase.from('tasks').delete().eq('id', id).select('id');
  if (error) return dbError('deleteTask', error);
  if (data.length === 0) return { ok: false, error: NOT_FOUND };
  return done();
}
