import { formatRupiah } from '@/lib/money/format';

describe('formatRupiah', () => {
  it('memakai titik ribuan', () => expect(formatRupiah(15000)).toBe('Rp 15.000'));
  it('nol', () => expect(formatRupiah(0)).toBe('Rp 0'));
  it('jutaan', () => expect(formatRupiah(2500000)).toBe('Rp 2.500.000'));
  it('negatif', () => expect(formatRupiah(-25000)).toBe('-Rp 25.000'));
});
