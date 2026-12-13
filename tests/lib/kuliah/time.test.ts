import { WEEKDAYS, normalizeTime, formatTime, formatTimeRange } from '@/lib/kuliah/time';

it('WEEKDAYS mulai Senin', () => expect(WEEKDAYS[0]).toBe('Senin'));
it('normalizeTime membuang detik', () => expect(normalizeTime('09:00:00')).toBe('09:00'));
it('normalizeTime membiarkan HH:MM', () => expect(normalizeTime('09:00')).toBe('09:00'));
it('formatTime memakai titik', () => expect(formatTime('13:05:00')).toBe('13.05'));
it('formatTimeRange memakai en dash', () =>
  expect(formatTimeRange('09:00:00', '10:40')).toBe('09.00–10.40'));
