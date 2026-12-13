// Kolom & pemetaan baris yang dipakai bersama oleh queries.ts dan actions.ts.

import type { ClassSessionRow, SessionSource, SessionStatus } from './types';

export const SESSION_COLUMNS =
  'id, course_id, schedule_id, number, occurs_on, planned_on, start_time, end_time, location, status, source, edited, topic, notes';

type RawSession = Omit<ClassSessionRow, 'status' | 'source'> & { status: string; source: string };

/** Postgres menyimpan status/source sebagai text; check constraint menjamin nilainya. */
export function toSessionRow<T extends RawSession>(r: T): Omit<T, 'status' | 'source'> & ClassSessionRow {
  return { ...r, status: r.status as SessionStatus, source: r.source as SessionSource };
}
