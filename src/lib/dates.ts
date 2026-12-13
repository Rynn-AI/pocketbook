// Zona waktu aplikasi selalu Asia/Jakarta (WIB). Server Vercel berjalan dalam UTC,
// jadi jangan pernah memakai `new Date().toISOString().slice(0, 10)` untuk "hari ini".

export const APP_TIME_ZONE = 'Asia/Jakarta';

// en-CA menghasilkan format YYYY-MM-DD.
const jakartaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function todayJakarta(now: Date = new Date()): string {
  return jakartaDate.format(now);
}

/** "2026-12-31" → "2026-12". */
export function monthKey(date: string): string {
  return date.slice(0, 7);
}

/** "2026-12" → { start: "2026-12-01", endExclusive: "2027-01-01" }. */
export function monthBounds(month: string): { start: string; endExclusive: string } {
  const [y, m] = month.split('-').map(Number);
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  return {
    start: `${month}-01`,
    endExclusive: `${nextY}-${String(nextM).padStart(2, '0')}-01`,
  };
}

/** Geser bulan: shiftMonth("2026-12", 1) → "2027-01". */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`;
}

/** Validasi "YYYY-MM". */
export function isMonthKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}
