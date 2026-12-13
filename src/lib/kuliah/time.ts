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
