import { pickQuickAddDefaults } from '@/lib/money/quick-add-defaults';
import { tx, wallet } from './helpers';

const wallets = [wallet({ id: 'arsip', archived: true }), wallet({ id: 'cash' }), wallet({ id: 'bca' })];

describe('pickQuickAddDefaults', () => {
  it('memakai transaksi jenis sama yang paling baru', () => {
    const recent = [
      tx({ kind: 'expense', wallet_id: 'cash', category_id: 'makan', created_at: '2026-12-13T01:00:00Z' }),
      tx({ kind: 'expense', wallet_id: 'bca', category_id: 'kos', created_at: '2026-12-13T03:00:00Z' }),
      tx({ kind: 'income', wallet_id: 'cash', category_id: 'saku', created_at: '2026-12-13T05:00:00Z' }),
    ];
    expect(pickQuickAddDefaults(recent, 'expense', wallets)).toEqual({ walletId: 'bca', categoryId: 'kos' });
    expect(pickQuickAddDefaults(recent, 'income', wallets)).toEqual({ walletId: 'cash', categoryId: 'saku' });
  });

  it('mengabaikan baris biaya admin', () => {
    const recent = [
      tx({ kind: 'expense', wallet_id: 'cash', category_id: 'makan', created_at: '2026-12-13T01:00:00Z' }),
      tx({ kind: 'expense', wallet_id: 'bca', category_id: 'admin', parent_transfer_id: 'tf', created_at: '2026-12-13T09:00:00Z' }),
    ];
    expect(pickQuickAddDefaults(recent, 'expense', wallets)).toEqual({ walletId: 'cash', categoryId: 'makan' });
  });

  it('dompet terakhir sudah diarsipkan → dompet aktif pertama', () => {
    const recent = [tx({ kind: 'expense', wallet_id: 'arsip', category_id: 'makan' })];
    expect(pickQuickAddDefaults(recent, 'expense', wallets)).toEqual({ walletId: 'cash', categoryId: 'makan' });
  });

  it('tanpa riwayat → dompet aktif pertama, kategori null', () =>
    expect(pickQuickAddDefaults([], 'expense', wallets)).toEqual({ walletId: 'cash', categoryId: null }));

  it('tanpa dompet aktif → walletId null', () =>
    expect(pickQuickAddDefaults([], 'expense', [wallet({ id: 'x', archived: true })])).toEqual({ walletId: null, categoryId: null }));
});
