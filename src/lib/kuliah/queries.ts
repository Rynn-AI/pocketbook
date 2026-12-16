import 'server-only';
import { addDays } from '@/lib/dates';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import { isUuid } from '@/lib/ids';
import { createClient } from '@/lib/supabase/server';
import { SESSION_COLUMNS, toSessionRow } from './rows';
import { previousSession } from './sessions';
import { STORAGE_BUCKET } from './storage';
import { SOON_DAYS } from './tasks';
import type {
  ClassSessionRow,
  CourseDocumentRow,
  CourseRow,
  ScheduleRow,
  SemesterBreakRow,
  SemesterRow,
  SessionPhotoRow,
  TaskKind,
  TaskRow,
} from './types';

/** Signed URL file privat berlaku 1 jam. */
const SIGNED_URL_SECONDS = 3600;

const SEMESTER_COLUMNS = 'id, name, starts_on, ends_on, is_active';
const BREAK_COLUMNS = 'id, semester_id, starts_on, ends_on, label';
const COURSE_COLUMNS = 'id, semester_id, name, code, lecturer, color';
const SCHEDULE_COLUMNS = 'id, course_id, weekday, start_time, end_time, location, class_code';
const PHOTO_COLUMNS = 'id, session_id, storage_path, size_bytes, width, height, created_at';
const DOCUMENT_COLUMNS = 'id, course_id, title, file_name, mime_type, storage_path, size_bytes, created_at';

const TASK_COLUMNS =
  'id, course_id, kind, title, due_on, due_time, location, notes, done_at, course:courses(id, name, color)';

export type SemesterWithBreaks = SemesterRow & { breaks: SemesterBreakRow[] };
export type SessionWithCourse = ClassSessionRow & { course: Pick<CourseRow, 'id' | 'name' | 'color'> };
export type TaskWithCourse = TaskRow & { course: Pick<CourseRow, 'id' | 'name' | 'color'> };
/** url/downloadUrl null kalau tautan gagal dibuat; dokumen tetap tampil supaya bisa dihapus. */
export type DocumentWithUrls = CourseDocumentRow & { url: string | null; downloadUrl: string | null };
export type PhotoWithUrl = SessionPhotoRow & { url: string };

function fail(what: string, error: unknown): never {
  console.error(`Gagal memuat ${what}`, error);
  throw new Error(`Gagal memuat ${what}.`);
}

const byStart = (a: { starts_on: string }, b: { starts_on: string }) => a.starts_on.localeCompare(b.starts_on);

/** Id user yang sedang login (klaim `sub`). */
export async function getUserId(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (typeof sub !== 'string') throw new Error('Sesi berakhir. Silakan masuk lagi.');
  return sub;
}

/** Semua semester beserta minggu liburnya, terbaru dulu. */
export async function getSemesters(): Promise<SemesterWithBreaks[]> {
  const supabase = await createClient();
  const [semesters, breaks] = await Promise.all([
    supabase.from('semesters').select(SEMESTER_COLUMNS).order('starts_on', { ascending: false }),
    supabase.from('semester_breaks').select(BREAK_COLUMNS),
  ]);
  if (semesters.error) fail('semester', semesters.error);
  if (breaks.error) fail('minggu libur', breaks.error);
  return semesters.data.map((s) => ({
    ...s,
    breaks: breaks.data.filter((b) => b.semester_id === s.id).sort(byStart),
  }));
}

export async function getActiveSemester(): Promise<SemesterWithBreaks | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('semesters').select(SEMESTER_COLUMNS).eq('is_active', true).maybeSingle();
  if (error) fail('semester aktif', error);
  if (!data) return null;
  const breaks = await supabase.from('semester_breaks').select(BREAK_COLUMNS).eq('semester_id', data.id);
  if (breaks.error) fail('minggu libur', breaks.error);
  return { ...data, breaks: breaks.data.sort(byStart) };
}

export async function getCourses(semesterId: string): Promise<CourseRow[]> {
  if (!isUuid(semesterId)) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from('courses').select(COURSE_COLUMNS).eq('semester_id', semesterId).order('name');
  if (error) fail('mata kuliah', error);
  return data;
}

/** Satu mata kuliah: jadwal, semua sesi, dan jumlah foto per sesi. Dokumen lewat getCourseDocuments. */
export async function getCourse(id: string): Promise<{
  course: CourseRow;
  schedules: ScheduleRow[];
  sessions: ClassSessionRow[];
  photoCounts: Record<string, number>;
} | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const course = await supabase.from('courses').select(COURSE_COLUMNS).eq('id', id).maybeSingle();
  if (course.error) fail('mata kuliah', course.error);
  if (!course.data) return null;

  const [schedules, sessions] = await Promise.all([
    supabase.from('course_schedules').select(SCHEDULE_COLUMNS).eq('course_id', id).order('weekday').order('start_time'),
    supabase.from('class_sessions').select(SESSION_COLUMNS).eq('course_id', id).order('occurs_on').order('start_time'),
  ]);
  if (schedules.error) fail('jadwal', schedules.error);
  if (sessions.error) fail('sesi', sessions.error);

  const photoCounts: Record<string, number> = {};
  const sessionIds = sessions.data.map((s) => s.id);
  if (sessionIds.length > 0) {
    const photos = await supabase.from('session_photos').select('session_id').in('session_id', sessionIds);
    if (photos.error) fail('foto', photos.error);
    for (const p of photos.data) photoCounts[p.session_id] = (photoCounts[p.session_id] ?? 0) + 1;
  }

  return {
    course: course.data,
    schedules: schedules.data,
    sessions: sessions.data.map(toSessionRow),
    photoCounts,
  };
}

/**
 * Dokumen satu mata kuliah dengan signed URL (buka + unduh dengan nama aslinya).
 * Hanya dipanggil di tab Dokumen. Tautan yang gagal dibuat menjadi null, bukan error halaman.
 */
export async function getCourseDocuments(courseId: string): Promise<DocumentWithUrls[]> {
  if (!isUuid(courseId)) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('course_documents')
    .select(DOCUMENT_COLUMNS)
    .eq('course_id', courseId)
    .order('created_at', { ascending: false });
  if (error) fail('dokumen', error);

  const bucket = supabase.storage.from(STORAGE_BUCKET);
  return Promise.all(
    data.map(async (d) => {
      const [view, download] = await Promise.all([
        bucket.createSignedUrl(d.storage_path, SIGNED_URL_SECONDS),
        bucket.createSignedUrl(d.storage_path, SIGNED_URL_SECONDS, { download: d.file_name }),
      ]);
      if (view.error || download.error) console.error('Gagal membuat tautan dokumen', d.id, view.error ?? download.error);
      return { ...d, url: view.data?.signedUrl ?? null, downloadUrl: download.data?.signedUrl ?? null };
    }),
  );
}

/** Sesi dari `from` s.d. `to` (inklusif) di semua mata kuliah, urut tanggal lalu jam. */
export async function getSessionsInRange(from: string, to: string): Promise<SessionWithCourse[]> {
  const supabase = await createClient();
  const rows = await fetchAllPages(async (start, end) => {
    const { data, error } = await supabase
      .from('class_sessions')
      .select(`${SESSION_COLUMNS}, course:courses(id, name, color)`)
      .gte('occurs_on', from)
      .lte('occurs_on', to)
      .order('occurs_on')
      .order('start_time')
      .order('id')
      .range(start, end);
    if (error) fail('sesi', error);
    return data;
  });
  return rows.map(toSessionRow);
}

/** Satu sesi: mata kuliahnya, sesi sebelumnya (bukan batal), dan fotonya (dengan signed URL). */
export async function getSessionDetail(id: string): Promise<{
  session: ClassSessionRow;
  course: CourseRow;
  previous: ClassSessionRow | null;
  photos: PhotoWithUrl[];
} | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const found = await supabase.from('class_sessions').select(SESSION_COLUMNS).eq('id', id).maybeSingle();
  if (found.error) fail('sesi', found.error);
  if (!found.data) return null;
  const session = toSessionRow(found.data);

  const [course, siblings, photos] = await Promise.all([
    supabase.from('courses').select(COURSE_COLUMNS).eq('id', session.course_id).single(),
    supabase.from('class_sessions').select(SESSION_COLUMNS).eq('course_id', session.course_id),
    supabase.from('session_photos').select(PHOTO_COLUMNS).eq('session_id', id).order('created_at'),
  ]);
  if (course.error) fail('mata kuliah', course.error);
  if (siblings.error) fail('sesi', siblings.error);
  if (photos.error) fail('foto', photos.error);

  let urls = new Map<string, string>();
  if (photos.data.length > 0) {
    const signed = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrls(photos.data.map((p) => p.storage_path), SIGNED_URL_SECONDS);
    if (signed.error) fail('tautan foto', signed.error);
    urls = new Map(signed.data.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  }

  return {
    session,
    course: course.data,
    previous: previousSession(siblings.data.map(toSessionRow), session),
    photos: photos.data.map((p) => ({ ...p, url: urls.get(p.storage_path) ?? '' })),
  };
}

/** Total byte foto + dokumen milik user (perkiraan pemakaian penyimpanan). */
export async function getStorageUsage(): Promise<number> {
  const supabase = await createClient();
  const sizes = async (table: 'session_photos' | 'course_documents') =>
    fetchAllPages(async (start, end) => {
      const { data, error } = await supabase.from(table).select('size_bytes').order('id').range(start, end);
      if (error) fail('pemakaian penyimpanan', error);
      return data;
    });
  const [photos, documents] = await Promise.all([sizes('session_photos'), sizes('course_documents')]);
  return [...photos, ...documents].reduce((sum, r) => sum + r.size_bytes, 0);
}

/** Jadwal mingguan beberapa mata kuliah sekaligus (untuk ringkasan di daftar mata kuliah). */
export async function getSchedulesForCourses(courseIds: string[]): Promise<ScheduleRow[]> {
  const ids = courseIds.filter(isUuid);
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('course_schedules')
    .select(SCHEDULE_COLUMNS)
    .in('course_id', ids)
    .order('weekday')
    .order('start_time');
  if (error) fail('jadwal', error);
  return data;
}

const toTask = <T extends { kind: string }>(r: T) => ({ ...r, kind: r.kind as TaskKind });

/** Semua tugas dan ujian, dari semester mana pun. */
export async function getTasks(): Promise<TaskWithCourse[]> {
  const supabase = await createClient();
  const rows = await fetchAllPages(async (from, to) => {
    const { data, error } = await supabase.from('tasks').select(TASK_COLUMNS).order('due_on').order('id').range(from, to);
    if (error) fail('tugas', error);
    return data;
  });
  return rows.map(toTask);
}

/** Untuk Beranda: tugas yang belum dicentang dan ujian yang belum lewat, sampai 7 hari lagi. */
export async function getUpcomingTasks(today: string): Promise<TaskWithCourse[]> {
  const supabase = await createClient();
  const rows = await fetchAllPages(async (from, to) => {
    const { data, error } = await supabase
      .from('tasks')
      .select(TASK_COLUMNS)
      .is('done_at', null)
      .lte('due_on', addDays(today, SOON_DAYS))
      .or(`kind.eq.tugas,due_on.gte.${today}`)
      .order('due_on')
      .order('id')
      .range(from, to);
    if (error) fail('tugas', error);
    return data;
  });
  return rows.map(toTask);
}

/** Tugas dan ujian dari `from` s.d. `to` (inklusif) untuk kalender. */
export async function getTasksInRange(from: string, to: string): Promise<TaskWithCourse[]> {
  const supabase = await createClient();
  const rows = await fetchAllPages(async (start, end) => {
    const { data, error } = await supabase
      .from('tasks')
      .select(TASK_COLUMNS)
      .gte('due_on', from)
      .lte('due_on', to)
      .order('due_on')
      .order('due_time', { nullsFirst: false })
      .order('id')
      .range(start, end);
    if (error) fail('tugas', error);
    return data;
  });
  return rows.map(toTask);
}

export async function getTask(id: string): Promise<TaskWithCourse | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from('tasks').select(TASK_COLUMNS).eq('id', id).maybeSingle();
  if (error) fail('tugas', error);
  return data && toTask(data);
}
