import { pickFavorites } from '@/lib/money/favorites';
import { tx, wallet } from './helpers';

const TODAY = '2026-12-14';
const wallets = [wallet({ id: 'cash' }), wallet({ id: 'bca' }), wallet({ id: 'arsip', archived: true })];
const kopi = (o: Parameters<typeof tx>[0] = {}) =>
  tx({ kind: 'expense', amount: 15000, wallet_id: 'cash', category_id: 'makan', note: 'Kopi', occurred_on: '2026-12-10', ...o });

describe('pickFavorites', () => {
  it('kombinasi yang dicatat minimal 3 kali jadi favorit; catatan tanpa beda huruf besar/spasi', () => {
    const favs = pickFavorites(
      [kopi(), kopi({ note: ' kopi ' }), kopi({ note: 'KOPI', created_at: '2026-12-13T10:00:00Z' })],
      TODAY,
      wallets,
    );
    // Teks catatan yang ditampilkan: dari pencatatan paling baru.
    expect(favs).toEqual([{ key: expect.any(String), amount: 15000, walletId: 'cash', categoryId: 'makan', note: 'KOPI', count: 3 }]);
  });

  it('baru dua kali → belum favorit', () => {
    expect(pickFavorites([kopi(), kopi()], TODAY, wallets)).toEqual([]);
  });

  it('hanya 60 hari terakhir (hari ini termasuk)', () => {
    expect(pickFavorites([kopi(), kopi(), kopi({ occurred_on: '2026-10-15' })], TODAY, wallets)).toEqual([]);
    expect(pickFavorites([kopi(), kopi(), kopi({ occurred_on: '2026-10-16' })], TODAY, wallets)).toHaveLength(1);
  });

  it('nominal, dompet, atau kategori berbeda → kelompok berbeda', () => {
    const favs = pickFavorites([kopi(), kopi(), kopi({ amount: 18000 }), kopi({ wallet_id: 'bca' }), kopi({ category_id: 'jajan' })], TODAY, wallets);
    expect(favs).toEqual([]);
  });

  it('tanpa catatan: kosong dan null dianggap sama, note null', () => {
    const favs = pickFavorites([kopi({ note: null }), kopi({ note: '' }), kopi({ note: '  ' })], TODAY, wallets);
    expect(favs).toHaveLength(1);
    expect(favs[0].note).toBeNull();
  });

  it('mengabaikan pemasukan, transfer, biaya admin, dan dompet yang diarsipkan', () => {
    const rows = [1, 2, 3].flatMap(() => [
      tx({ kind: 'income', amount: 500000, wallet_id: 'bca', category_id: 'saku', occurred_on: '2026-12-10' }),
      tx({ kind: 'transfer', amount: 50000, wallet_id: 'bca', to_wallet_id: 'cash', occurred_on: '2026-12-10' }),
      tx({ kind: 'expense', amount: 2500, wallet_id: 'bca', category_id: 'admin', parent_transfer_id: 'tf', occurred_on: '2026-12-10' }),
      kopi({ wallet_id: 'arsip' }),
    ]);
    expect(pickFavorites(rows, TODAY, wallets)).toEqual([]);
  });

  it('urut dari yang paling sering, lalu yang terbaru; maksimal 4', () => {
    const group = (note: string, n: number, at: string) =>
      Array.from({ length: n }, () => kopi({ note, created_at: at }));
    const favs = pickFavorites(
      [
        ...group('A', 3, '2026-12-10T01:00:00Z'),
        ...group('B', 5, '2026-12-01T01:00:00Z'),
        ...group('C', 3, '2026-12-12T01:00:00Z'),
        ...group('D', 4, '2026-12-05T01:00:00Z'),
        ...group('E', 3, '2026-12-08T01:00:00Z'),
      ],
      TODAY,
      wallets,
    );
    expect(favs.map((f) => f.note)).toEqual(['B', 'D', 'C', 'A']);
  });
});
