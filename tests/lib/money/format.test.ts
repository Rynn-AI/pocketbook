import { formatRupiah, formatShortRupiah, parseBalanceInput, parseRupiahInput } from '@/lib/money/format';

describe('parseBalanceInput (saldo awal: boleh 0 dan negatif)', () => {
  it.each([
    ['0', 0], ['', 0], ['50.000', 50000], ['-25.000', -25000], ['- Rp 1.000', -1000], ['Rp 1.000.000', 1000000],
  ])('parse %s', (s, n) => expect(parseBalanceInput(s)).toBe(n));
  it.each(['abc', '12.5', '--5', '1.50.000'])('tolak %s', (s) => expect(parseBalanceInput(s)).toBeNull());
});

describe('formatRupiah', () => {
  it('memakai titik ribuan', () => expect(formatRupiah(15000)).toBe('Rp 15.000'));
  it('nol', () => expect(formatRupiah(0)).toBe('Rp 0'));
  it('jutaan', () => expect(formatRupiah(2500000)).toBe('Rp 2.500.000'));
  it('negatif', () => expect(formatRupiah(-25000)).toBe('-Rp 25.000'));
});

describe('parseRupiahInput', () => {
  it.each([
    ['15000', 15000], ['15.000', 15000], ['Rp 15.000', 15000], ['rp15.000', 15000],
    ['15,000', 15000], [' 2.500.000 ', 2500000],
  ])('parse %s', (s, n) => expect(parseRupiahInput(s)).toBe(n));

  it.each(['', '0', 'abc', '-5000', '12.5', '1.50.000', '15rb'])('tolak %s', (s) =>
    expect(parseRupiahInput(s)).toBeNull());
});

describe('formatShortRupiah (label tombol favorit)', () => {
  it.each([
    [15000, '15rb'],
    [1500, '1,5rb'],
    [2500000, '2,5jt'],
    [1250000, '1,25jt'],
    [10000000, '10jt'],
    [500, '500'],
    [12750, '12,75rb'],
    [999950, '999,95rb'],
    // Tidak bisa disingkat tanpa membulatkan → tulis lengkap.
    [12753, '12.753'],
    [99999, '99.999'],
    [1255000, '1.255.000'],
  ])('%i → %s', (n, s) => expect(formatShortRupiah(n)).toBe(s));
});
