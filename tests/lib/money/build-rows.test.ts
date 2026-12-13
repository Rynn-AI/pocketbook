import { buildTransactionRows } from '@/lib/money/build-rows';

describe('buildTransactionRows', () => {
  it('pengeluaran: tanpa baris fee', () => {
    const { main, fee } = buildTransactionRows(
      { kind: 'expense', amount: 15000, walletId: 'w1', categoryId: 'c1', occurredOn: '2026-12-13', note: '' },
      'admin',
    );
    expect(fee).toBeNull();
    expect(main).toEqual({
      kind: 'expense', amount: 15000, wallet_id: 'w1', to_wallet_id: null, category_id: 'c1',
      occurred_on: '2026-12-13', note: null,
    });
  });

  it('transfer dengan biaya admin: baris fee terpisah dari dompet asal', () => {
    const { main, fee } = buildTransactionRows(
      { kind: 'transfer', amount: 200000, walletId: 'bca', toWalletId: 'cash', occurredOn: '2026-12-13', note: 'Tarik tunai', fee: 2500 },
      'admin',
    );
    expect(main.kind).toBe('transfer');
    expect(main.category_id).toBeNull();
    expect(main.to_wallet_id).toBe('cash');
    expect(main.note).toBe('Tarik tunai');
    expect(fee).toEqual({
      kind: 'expense', amount: 2500, wallet_id: 'bca', category_id: 'admin', to_wallet_id: null,
      occurred_on: '2026-12-13', note: 'Biaya admin transfer',
    });
  });

  it.each([0, undefined])('transfer dengan fee %s: tanpa baris fee', (f) => {
    const { fee } = buildTransactionRows(
      { kind: 'transfer', amount: 1000, walletId: 'a', toWalletId: 'b', occurredOn: '2026-12-13', fee: f },
      'admin',
    );
    expect(fee).toBeNull();
  });
});
