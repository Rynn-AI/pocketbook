import { addDays, isoWeekday } from '@/lib/dates';
import { WEEKDAYS, formatSessionDate, formatTime } from './time';
import type { TaskRow } from './types';

/** "7 hari ke depan" = hari ini sampai sekian hari lagi (inklusif). */
export const SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

type Due = Pick<TaskRow, 'kind' | 'due_on' | 'due_time' | 'done_at'>;

/** Tugas selesai bila dicentang; ujian selesai sendiri setelah harinya lewat (WIB). */
export function taskDone(t: Pick<TaskRow, 'kind' | 'due_on' | 'done_at'>, today: string): boolean {
  return t.kind === 'ujian' ? t.due_on < today : t.done_at !== null;
}

/** Urut tanggal lalu jam; tanpa jam dianggap akhir hari. */
function byDue(a: Due, b: Due): number {
  return a.due_on.localeCompare(b.due_on) || (a.due_time ?? '99').localeCompare(b.due_time ?? '99');
}

export interface TaskGroups<T> {
  overdue: T[];
  soon: T[];
  later: T[];
  /** Terbaru dulu. */
  done: T[];
}

export function groupTasks<T extends Due>(tasks: T[], today: string): TaskGroups<T> {
  const limit = addDays(today, SOON_DAYS);
  const groups: TaskGroups<T> = { overdue: [], soon: [], later: [], done: [] };
  for (const t of [...tasks].sort(byDue)) {
    if (taskDone(t, today)) groups.done.push(t);
    else if (t.due_on < today) groups.overdue.push(t);
    else if (t.due_on <= limit) groups.soon.push(t);
    else groups.later.push(t);
  }
  groups.done.reverse();
  return groups;
}

/**
 * Untuk Beranda: yang terlambat dan yang jatuh dalam 7 hari. Yang akan datang selalu dapat
 * minimal 2 tempat, supaya ujian besok tidak tertutup tugas lama yang belum dicentang.
 */
export function homeTasks<T extends Due>(tasks: T[], today: string, max = 3): T[] {
  const { overdue, soon } = groupTasks(tasks, today);
  const lateSlots = max - Math.min(soon.length, 2);
  const late = overdue.slice(Math.max(0, overdue.length - lateSlots));
  return [...late, ...soon].slice(0, max);
}

/** "Besok · 23.59", "Jumat · 09.00", "3 hari lalu", atau tanggalnya bila jauh atau sudah selesai. */
export function dueLabel(t: Due, today: string): string {
  if (taskDone(t, today)) return formatSessionDate(t.due_on);
  // Kedua tanggal dibaca sebagai UTC, jadi selisihnya selalu hari penuh.
  const days = (Date.parse(t.due_on) - Date.parse(today)) / DAY_MS;
  if (days < 0) return days === -1 ? 'Kemarin' : `${-days} hari lalu`;
  const day =
    days === 0
      ? 'Hari ini'
      : days === 1
        ? 'Besok'
        : days < 7
          ? WEEKDAYS[isoWeekday(t.due_on) - 1]
          : formatSessionDate(t.due_on);
  return t.due_time ? `${day} · ${formatTime(t.due_time)}` : day;
}

/** Jumlah tugas/ujian per tanggal untuk tanda di kalender bulan; tugas yang sudah dicentang diabaikan. */
export function taskDates(tasks: Pick<TaskRow, 'due_on' | 'done_at'>[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const t of tasks) {
    if (t.done_at === null) out.set(t.due_on, (out.get(t.due_on) ?? 0) + 1);
  }
  return out;
}
