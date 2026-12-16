// Baris tabel Kuliah (kolom = migrasi kuliah_schema, tanpa user_id/created_at kecuali disebut).

export type SessionStatus = 'scheduled' | 'cancelled';
export type SessionSource = 'auto' | 'manual';

export interface SemesterRow {
  id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  is_active: boolean;
}

export interface SemesterBreakRow {
  id: string;
  semester_id: string;
  starts_on: string;
  ends_on: string;
  label: string | null;
}

export interface CourseRow {
  id: string;
  semester_id: string;
  name: string;
  code: string | null;
  lecturer: string | null;
  color: string;
}

export interface ScheduleRow {
  id: string;
  course_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  location: string | null;
  class_code: string | null;
}

export interface ClassSessionRow {
  id: string;
  course_id: string;
  schedule_id: string | null;
  number: number;
  occurs_on: string;
  /** Tanggal asli dari jadwal mingguan (sesi otomatis); tidak berubah saat sesi digeser. */
  planned_on: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  status: SessionStatus;
  source: SessionSource;
  edited: boolean;
  topic: string | null;
  notes: string | null;
}

export interface SessionPhotoRow {
  id: string;
  session_id: string;
  storage_path: string;
  size_bytes: number;
  width: number;
  height: number;
  created_at: string;
}

export interface CourseDocumentRow {
  id: string;
  course_id: string;
  title: string;
  file_name: string;
  mime_type: string;
  storage_path: string;
  size_bytes: number;
  created_at: string;
}

export type TaskKind = 'tugas' | 'ujian';

export interface TaskRow {
  id: string;
  course_id: string;
  kind: TaskKind;
  title: string;
  due_on: string;
  due_time: string | null;
  /** Hanya untuk ujian. */
  location: string | null;
  notes: string | null;
  /** Hanya untuk tugas; ujian selesai sendiri setelah harinya lewat. */
  done_at: string | null;
}
