// Aturan sesi kuliah: pembuatan otomatis dari jadwal, perubahan jadwal, sesi sebelumnya.
// Fungsi murni; tanggal "YYYY-MM-DD", jam dinormalkan ke "HH:MM".

import { addDays, isoWeekday } from '@/lib/dates';
import { normalizeTime } from './time';
import type { ClassSessionRow } from './types';

export interface SemesterRange {
  starts_on: string;
  ends_on: string;
  breaks: { starts_on: string; ends_on: string }[];
}
export interface ScheduleSlot { id: string; weekday: number; start_time: string; end_time: string; location: string | null }
export interface PlannedSession { schedule_id: string; occurs_on: string; start_time: string; end_time: string; location: string | null }
export interface NewSession extends PlannedSession { course_id: string; number: number; source: 'auto' }
export interface SessionTimeUpdate { id: string; start_time: string; end_time: string; location: string | null }

function byDateTime(a: { occurs_on: string; start_time: string }, b: { occurs_on: string; start_time: string }): number {
  if (a.occurs_on !== b.occurs_on) return a.occurs_on < b.occurs_on ? -1 : 1;
  const ta = normalizeTime(a.start_time);
  const tb = normalizeTime(b.start_time);
  return ta === tb ? 0 : ta < tb ? -1 : 1;
}

/** Semua pertemuan dari max(from, awal semester) s.d. akhir semester, kecuali di rentang libur (inklusif). */
export function generateSessionDates(range: SemesterRange, from: string, schedules: ScheduleSlot[]): PlannedSession[] {
  const out: PlannedSession[] = [];
  const isBreak = (d: string) => range.breaks.some((b) => d >= b.starts_on && d <= b.ends_on);
  const start = from > range.starts_on ? from : range.starts_on;
  for (let d = start; d <= range.ends_on; d = addDays(d, 1)) {
    if (isBreak(d)) continue;
    const wd = isoWeekday(d);
    for (const s of schedules) {
      if (s.weekday !== wd) continue;
      out.push({
        schedule_id: s.id, occurs_on: d,
        start_time: normalizeTime(s.start_time), end_time: normalizeTime(s.end_time), location: s.location,
      });
    }
  }
  return out.sort(byDateTime);
}

/** Sesi berisi = ada topik/catatan (setelah trim) atau ada foto. */
export function hasContent(s: Pick<ClassSessionRow, 'id' | 'topic' | 'notes'>, photoSessionIds: Set<string>): boolean {
  return Boolean(s.topic?.trim()) || Boolean(s.notes?.trim()) || photoSessionIds.has(s.id);
}

/** Nomor terbesar + 1, atau 1 kalau belum ada sesi. */
export function nextSessionNumber(sessions: { number: number }[]): number {
  return sessions.reduce((max, s) => Math.max(max, s.number), 0) + 1;
}

/**
 * Rencana perubahan saat jadwal mata kuliah (atau semesternya) disimpan.
 *
 * - Sesi yang **dipertahankan** (sudah lewat/hari ini, berisi, batal, digeser, atau manual) tidak pernah
 *   diubah, dan tetap memegang slot jadwal aslinya (`schedule_id` + `planned_on`), jadi tidak ada sesi
 *   pengganti yang muncul di tanggal aslinya.
 * - Sesi otomatis yang akan datang dan masih kosong **dibuat ulang**: semua kandidat yang tersisa dinomori
 *   urut tanggal, mulai setelah nomor terbesar sesi yang dipertahankan. Sesi kosong yang tanggal dan
 *   nomornya sudah sama dibiarkan (paling banyak jam/ruangannya diperbarui); sisanya dihapus dan dibuat baru.
 */
export function planScheduleChange(a: {
  courseId: string; range: SemesterRange; schedules: ScheduleSlot[];
  existing: ClassSessionRow[]; photoSessionIds: Set<string>; today: string;
}): { deleteIds: string[]; update: SessionTimeUpdate[]; create: NewSession[] } {
  const from = a.existing.length === 0 ? a.range.starts_on : addDays(a.today, 1);
  const replaceable = (s: ClassSessionRow) =>
    s.source === 'auto' && !s.edited && s.status === 'scheduled' && s.occurs_on > a.today && !hasContent(s, a.photoSessionIds);

  const kept = a.existing.filter((s) => !replaceable(s));
  const keptPlanned = new Set(kept.flatMap((s) => (s.schedule_id && s.planned_on ? [`${s.schedule_id}|${s.planned_on}`] : [])));
  const keptSlots = new Set(kept.map((s) => `${s.occurs_on}|${normalizeTime(s.start_time)}`));

  let number = nextSessionNumber(kept);
  const wanted = generateSessionDates(a.range, from, a.schedules)
    .filter((c) => !keptPlanned.has(`${c.schedule_id}|${c.occurs_on}`) && !keptSlots.has(`${c.occurs_on}|${c.start_time}`))
    .map((c) => ({ ...c, course_id: a.courseId, number: number++, source: 'auto' as const }));

  const slotKey = (scheduleId: string | null, date: string, n: number) => `${scheduleId}|${date}|${n}`;
  const wantedByKey = new Map(wanted.map((w) => [slotKey(w.schedule_id, w.occurs_on, w.number), w]));

  const deleteIds: string[] = [];
  const update: SessionTimeUpdate[] = [];
  const reused = new Set<string>();
  for (const s of a.existing) {
    if (!replaceable(s)) continue;
    const k = slotKey(s.schedule_id, s.occurs_on, s.number);
    const w = wantedByKey.get(k);
    if (!w || reused.has(k)) {
      deleteIds.push(s.id);
      continue;
    }
    reused.add(k);
    if (normalizeTime(s.start_time) !== w.start_time || normalizeTime(s.end_time) !== w.end_time || s.location !== w.location) {
      update.push({ id: s.id, start_time: w.start_time, end_time: w.end_time, location: w.location });
    }
  }

  const create = wanted.filter((w) => !reused.has(slotKey(w.schedule_id, w.occurs_on, w.number)));
  return { deleteIds, update, create };
}

/** Sesi tidak batal terakhir sebelum `current` (menurut tanggal lalu jam). */
export function previousSession<T extends Pick<ClassSessionRow, 'id' | 'occurs_on' | 'start_time' | 'status'>>(
  sessions: T[], current: T,
): T | null {
  let best: T | null = null;
  for (const s of sessions) {
    if (s.id === current.id || s.status === 'cancelled' || byDateTime(s, current) >= 0) continue;
    if (!best || byDateTime(s, best) > 0) best = s;
  }
  return best;
}

/** Sesi hari ini dan besok (termasuk yang batal), urut jam. `today` = tanggal WIB. */
export function todayAndTomorrow<T extends Pick<ClassSessionRow, 'occurs_on' | 'start_time'>>(
  sessions: T[], today: string,
): { today: T[]; tomorrow: T[] } {
  const tomorrow = addDays(today, 1);
  const pick = (d: string) => sessions.filter((s) => s.occurs_on === d).sort(byDateTime);
  return { today: pick(today), tomorrow: pick(tomorrow) };
}

/** Titik warna mata kuliah per tanggal untuk kalender bulan: maks `max` titik, sisanya `extra`. Sesi batal diabaikan. */
export function calendarDots(
  sessions: (Pick<ClassSessionRow, 'occurs_on' | 'start_time' | 'status'> & { course: { color: string } })[],
  max = 3,
): Map<string, { colors: string[]; extra: number }> {
  const byDate = new Map<string, typeof sessions>();
  for (const s of sessions) {
    if (s.status === 'cancelled') continue;
    byDate.set(s.occurs_on, [...(byDate.get(s.occurs_on) ?? []), s]);
  }
  const out = new Map<string, { colors: string[]; extra: number }>();
  for (const [date, list] of byDate) {
    const sorted = [...list].sort(byDateTime);
    out.set(date, { colors: sorted.slice(0, max).map((s) => s.course.color), extra: Math.max(0, sorted.length - max) });
  }
  return out;
}

/**
 * Hari yang ditampilkan di Beranda: hari ini kalau ada sesi (termasuk yang batal, supaya
 * batalnya terlihat), kalau tidak besok, kalau keduanya kosong null.
 */
export function homeDay<T>(days: { today: T[]; tomorrow: T[] }): { which: 'today' | 'tomorrow'; sessions: T[] } | null {
  if (days.today.length > 0) return { which: 'today', sessions: days.today };
  if (days.tomorrow.length > 0) return { which: 'tomorrow', sessions: days.tomorrow };
  return null;
}
