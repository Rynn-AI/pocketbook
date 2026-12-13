import { arrangeHistory, formatDateHeading } from '@/lib/money/history';
import { tx } from './helpers';

it('judul tanggal berbahasa Indonesia', () =>
  expect(formatDateHeading('2026-12-12')).toBe('Sabtu, 12 Desember 2026'));

describe('arrangeHistory', () => {
  it('mengelompokkan per tanggal (terbaru dulu) dan menaruh biaya admin di bawah transfernya', () => {
    const transfer = tx({ id: 'tf', kind: 'transfer', to_wallet_id: 'bca', occurred_on: '2026-12-13', created_at: '2026-12-13T02:00:00Z' });
    const fee = tx({ id: 'fee', kind: 'expense', category_id: 'admin', parent_transfer_id: 'tf', occurred_on: '2026-12-13', created_at: '2026-12-13T02:00:01Z' });
    const makan = tx({ id: 'makan', occurred_on: '2026-12-13', created_at: '2026-12-13T05:00:00Z' });
    const kemarin = tx({ id: 'kemarin', occurred_on: '2026-12-12', created_at: '2026-12-12T05:00:00Z' });

    const groups = arrangeHistory([fee, kemarin, transfer, makan]);
    expect(groups.map((g) => g.date)).toEqual(['2026-12-13', '2026-12-12']);
    expect(groups[0].items.map((i) => [i.tx.id, i.isFee])).toEqual([
      ['makan', false], ['tf', false], ['fee', true],
    ]);
    expect(groups[1].items.map((i) => i.tx.id)).toEqual(['kemarin']);
  });

  it('biaya admin tanpa transfer induk di daftar tetap tampil', () => {
    const fee = tx({ id: 'fee', category_id: 'admin', parent_transfer_id: 'hilang' });
    expect(arrangeHistory([fee])[0].items.map((i) => [i.tx.id, i.isFee])).toEqual([['fee', true]]);
  });
});
