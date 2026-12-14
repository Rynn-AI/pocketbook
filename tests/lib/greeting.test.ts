import { formatLongDate, greeting } from '@/lib/greeting';

it.each([
  [4, 'Selamat pagi!'], [10, 'Selamat pagi!'], [11, 'Selamat siang!'], [14, 'Selamat siang!'],
  [15, 'Selamat sore!'], [17, 'Selamat sore!'], [18, 'Selamat malam!'], [0, 'Selamat malam!'], [3, 'Selamat malam!'],
])('jam %i → %s', (hour, text) => expect(greeting(hour, null)).toBe(text));

it('dengan nama', () => expect(greeting(8, 'Rina')).toBe('Selamat pagi, Rina'));

it('tanggal panjang', () => expect(formatLongDate('2026-12-14')).toBe('Senin, 14 Desember'));
