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

// h23: jam 0–23 (beberapa runtime memberi "24" untuk tengah malam dengan h24).
const jakartaHourFormat = new Intl.DateTimeFormat('en-GB', { timeZone: APP_TIME_ZONE, hour: 'numeric', hourCycle: 'h23' });

/** Jam sekarang di WIB, 0–23. */
export function jakartaHour(now: Date): number {
  return Number(jakartaHourFormat.format(now));
}

const jakartaTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIME_ZONE,
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

/** Menit dalam hari di WIB, 0–1439 (12.30 WIB → 750). */
export function jakartaMinutes(date: Date): number {
  const parts = jakartaTimeFormat.formatToParts(date);
  const value = (type: 'hour' | 'minute') => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return value('hour') * 60 + value('minute');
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

// ===== Aritmetika tanggal "YYYY-MM-DD" =====
// Selalu lewat UTC supaya tidak terpengaruh zona waktu mesin.

function parseUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function formatUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** addDays("2026-12-31", 1) → "2027-01-01". */
export function addDays(date: string, n: number): string {
  const d = parseUtc(date);
  d.setUTCDate(d.getUTCDate() + n);
  return formatUtc(d);
}

/** Hari ISO: 1 = Senin … 7 = Minggu. */
export function isoWeekday(date: string): number {
  return parseUtc(date).getUTCDay() || 7;
}

/** Senin di minggu yang memuat `date`. */
export function startOfWeek(date: string): string {
  return addDays(date, 1 - isoWeekday(date));
}

/** Minggu-minggu (Senin–Minggu) yang menutupi bulan "YYYY-MM". */
export function monthGrid(month: string): string[][] {
  const { start, endExclusive } = monthBounds(month);
  const weeks: string[][] = [];
  for (let monday = startOfWeek(start); monday < endExclusive; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(monday, i)));
  }
  return weeks;
}

/** Validasi "YYYY-MM-DD" yang benar-benar ada di kalender (tolak 2026-02-30). */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = parseUtc(value);
  return !Number.isNaN(d.getTime()) && formatUtc(d) === value;
}
