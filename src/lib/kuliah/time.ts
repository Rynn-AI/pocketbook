// Jam dari Postgres datang sebagai "HH:MM:SS"; dari <input type="time"> sebagai "HH:MM".

export const WEEKDAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;

/** '09:00:00' | '09:00' → '09:00'. */
export function normalizeTime(t: string): string {
  return t.slice(0, 5);
}

/** '09:00:00' → '09.00' (gaya Indonesia). */
export function formatTime(t: string): string {
  return normalizeTime(t).replace(':', '.');
}

/** '09.00–10.40'. */
export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

// Tanggal "YYYY-MM-DD" dibaca sebagai UTC supaya hari tidak bergeser.
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const sessionDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
const utc = (date: string) => new Date(`${date}T00:00:00Z`);

/** '2026-09-07' → '7 Sep 2026'. */
export function formatShortDate(date: string): string {
  return shortDate.format(utc(date));
}

/** '7 Sep 2026 – 17 Jan 2027'. */
export function formatDateRange(start: string, end: string): string {
  return `${formatShortDate(start)} – ${formatShortDate(end)}`;
}

/** '2026-09-07' → 'Senin, 7 Sep'. */
export function formatSessionDate(date: string): string {
  return sessionDate.format(utc(date));
}
