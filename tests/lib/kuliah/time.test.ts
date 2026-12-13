import { WEEKDAYS, formatDateRange, formatSessionDate, formatShortDate, formatTime, formatTimeRange, normalizeTime } from '@/lib/kuliah/time';

it('WEEKDAYS mulai Senin', () => expect(WEEKDAYS[0]).toBe('Senin'));
it('normalizeTime membuang detik', () => expect(normalizeTime('09:00:00')).toBe('09:00'));
it('normalizeTime membiarkan HH:MM', () => expect(normalizeTime('09:00')).toBe('09:00'));
it('formatTime memakai titik', () => expect(formatTime('13:05:00')).toBe('13.05'));
it('formatTimeRange memakai en dash', () =>
  expect(formatTimeRange('09:00:00', '10:40')).toBe('09.00–10.40'));
it('formatShortDate', () => expect(formatShortDate('2026-09-07')).toBe('7 Sep 2026'));
it('formatDateRange', () => expect(formatDateRange('2026-09-07', '2027-01-17')).toBe('7 Sep 2026 – 17 Jan 2027'));
it('formatSessionDate memakai nama hari', () => expect(formatSessionDate('2026-09-07')).toBe('Senin, 7 Sep'));
