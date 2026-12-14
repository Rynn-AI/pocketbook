import { jakartaMinutes } from '@/lib/dates';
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

describe('pickQuickAddDefaults menurut jam', () => {
  // WIB = UTC+7: 12.00 WIB = 05.00Z.
  const NOON = new Date('2026-12-13T05:30:00Z'); // 12.30 WIB
  const makan = (at: string) => tx({ kind: 'expense', wallet_id: 'cash', category_id: 'makan', created_at: at });
  const kos = tx({ kind: 'expense', wallet_id: 'bca', category_id: 'kos', created_at: '2026-12-12T13:00:00Z' }); // 20.00 WIB, terakhir

  it('kategori yang paling sering di sekitar jam sekarang; dompet tetap dari transaksi terakhir', () => {
    const recent = [makan('2026-12-10T05:00:00Z'), makan('2026-12-11T05:10:00Z'), makan('2026-12-12T04:50:00Z'), kos];
    expect(pickQuickAddDefaults(recent, 'expense', wallets, NOON)).toEqual({ walletId: 'bca', categoryId: 'makan' });
  });

  it('baru sekali di jam ini → tetap kategori terakhir', () => {
    expect(pickQuickAddDefaults([makan('2026-12-11T05:00:00Z'), kos], 'expense', wallets, NOON).categoryId).toBe('kos');
  });

  it('lebih dari 60 menit dari jam sekarang tidak dihitung', () => {
    const recent = [makan('2026-12-10T03:00:00Z'), makan('2026-12-11T07:00:00Z'), kos]; // 10.00 dan 14.00 WIB
    expect(pickQuickAddDefaults(recent, 'expense', wallets, NOON).categoryId).toBe('kos');
  });

  it('lebih tua dari 30 hari diabaikan', () => {
    const recent = [makan('2026-11-01T05:00:00Z'), makan('2026-11-02T05:00:00Z'), makan('2026-11-03T05:00:00Z'), kos];
    expect(pickQuickAddDefaults(recent, 'expense', wallets, NOON).categoryId).toBe('kos');
  });

  it('23.30 dan 00.20 berdekatan (melewati tengah malam)', () => {
    const now = new Date('2026-12-13T17:20:00Z'); // 00.20 WIB 14 Des
    const jajan = (at: string) => tx({ kind: 'expense', category_id: 'jajan', created_at: at });
    const recent = [jajan('2026-12-11T16:30:00Z'), jajan('2026-12-12T16:40:00Z'), tx({ kind: 'expense', category_id: 'kos', created_at: '2026-12-13T10:00:00Z' })];
    expect(pickQuickAddDefaults(recent, 'expense', wallets, now).categoryId).toBe('jajan');
  });

  it('jenis lain dan baris biaya admin tidak ikut dihitung', () => {
    const recent = [
      tx({ kind: 'income', category_id: 'saku', created_at: '2026-12-10T05:00:00Z' }),
      tx({ kind: 'income', category_id: 'saku', created_at: '2026-12-11T05:00:00Z' }),
      tx({ kind: 'expense', category_id: 'admin', parent_transfer_id: 'tf1', created_at: '2026-12-10T05:00:00Z' }),
      tx({ kind: 'expense', category_id: 'admin', parent_transfer_id: 'tf2', created_at: '2026-12-11T05:00:00Z' }),
      kos,
    ];
    expect(pickQuickAddDefaults(recent, 'expense', wallets, NOON).categoryId).toBe('kos');
    expect(pickQuickAddDefaults(recent, 'income', wallets, NOON).categoryId).toBe('saku');
  });

  it('seri → kategori yang dicatat paling baru', () => {
    const kopi = (at: string) => tx({ kind: 'expense', category_id: 'kopi', created_at: at });
    const recent = [makan('2026-12-09T05:00:00Z'), makan('2026-12-10T05:00:00Z'), kopi('2026-12-08T05:00:00Z'), kopi('2026-12-11T05:00:00Z'), kos];
    expect(pickQuickAddDefaults(recent, 'expense', wallets, NOON).categoryId).toBe('kopi');
  });
});

describe('jakartaMinutes', () => {
  it('05.30Z → 12.30 WIB → 750', () => expect(jakartaMinutes(new Date('2026-12-13T05:30:00Z'))).toBe(750));
  it('17.20Z → 00.20 WIB → 20', () => expect(jakartaMinutes(new Date('2026-12-13T17:20:00Z'))).toBe(20));
});
