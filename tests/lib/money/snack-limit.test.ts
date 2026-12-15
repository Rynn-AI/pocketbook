import { defaultExcluded, snackLimitFrom, snackLimitSchema, snackProgress } from '@/lib/money/snack-limit';
import type { CategoryRow } from '@/lib/money/types';
import { tx } from './helpers';

const TODAY = '2026-12-15'; // 17 hari tersisa, hari ini termasuk
const limit = { amount: 800_000, excluded: ['kos', 'admin'] };
const spend = (amount: number, o: Parameters<typeof tx>[0] = {}) =>
  tx({ kind: 'expense', amount, category_id: 'makan', occurred_on: '2026-12-10', ...o });

describe('snackProgress', () => {
  it('sisa, rasio, dan jatah per hari (dibulatkan ke bawah ke ribuan)', () => {
    expect(snackProgress(limit, [spend(300_000), spend(180_000)], TODAY)).toEqual({
      limit: 800_000,
      spent: 480_000,
      remaining: 320_000,
      ratio: 0.6,
      state: 'ok',
      perDay: 18_000,
    });
  });

  it('hanya pengeluaran bulan ini dari kategori yang dihitung', () => {
    const txs = [
      spend(50_000),
      spend(900_000, { category_id: 'kos' }),
      spend(2_500, { category_id: 'admin', parent_transfer_id: 'tf' }),
      spend(70_000, { occurred_on: '2026-11-30' }),
      spend(70_000, { occurred_on: '2027-01-01' }),
      tx({ kind: 'income', amount: 1_000_000, category_id: 'saku', occurred_on: '2026-12-01' }),
      tx({ kind: 'transfer', amount: 200_000, to_wallet_id: 'bca', occurred_on: '2026-12-02' }),
    ];
    expect(snackProgress(limit, txs, TODAY)?.spent).toBe(50_000);
  });

  it('kategori yang belum dikenal (dibuat setelah batas disimpan) ikut dihitung', () => {
    expect(snackProgress(limit, [spend(25_000, { category_id: 'baru' })], TODAY)?.spent).toBe(25_000);
  });

  it.each([
    [639_999, 'ok', 160_001],
    [640_000, 'warn', 160_000],
    [800_000, 'warn', 0],
    [800_001, 'over', -1],
  ])('terpakai %i → %s, sisa %i', (spent, state, remaining) => {
    expect(snackProgress(limit, [spend(spent)], TODAY)).toMatchObject({ state, remaining });
  });

  it('jatah per hari kosong bila habis, lewat batas, atau di bawah Rp 1.000', () => {
    expect(snackProgress(limit, [spend(800_000)], TODAY)?.perDay).toBeNull();
    expect(snackProgress(limit, [spend(840_000)], TODAY)?.perDay).toBeNull();
    expect(snackProgress(limit, [spend(790_000)], TODAY)?.perDay).toBeNull(); // 10.000 / 17
  });

  it('hari terakhir bulan → tanpa jatah per hari; akhir Februari kabisat tersisa 2 hari', () => {
    expect(snackProgress(limit, [], '2026-12-31')?.perDay).toBeNull();
    expect(snackProgress(limit, [], '2028-02-28')?.perDay).toBe(400_000);
    expect(snackProgress(limit, [], '2027-02-28')?.perDay).toBeNull();
  });

  it('batas belum diatur atau dimatikan → null', () => {
    expect(snackProgress(null, [spend(1000)], TODAY)).toBeNull();
    expect(snackProgress({ amount: null, excluded: [] }, [spend(1000)], TODAY)).toBeNull();
  });
});

describe('snackLimitFrom', () => {
  const id = '11111111-1111-4111-8111-111111111111';

  it('membaca bentuk yang benar, termasuk yang dimatikan', () => {
    expect(snackLimitFrom({ nickname: 'Rina', snack_limit: { amount: 800_000, excluded: [id] } })).toEqual({
      amount: 800_000,
      excluded: [id],
    });
    expect(snackLimitFrom({ snack_limit: { amount: null, excluded: [] } })).toEqual({ amount: null, excluded: [] });
  });

  it.each([
    undefined,
    null,
    'teks',
    {},
    { snack_limit: null },
    { snack_limit: { amount: '800000', excluded: [] } },
    { snack_limit: { amount: -1, excluded: [] } },
    { snack_limit: { amount: 1.5, excluded: [] } },
    { snack_limit: { amount: 800_000, excluded: 'x' } },
    { snack_limit: { amount: 800_000 } },
  ])('bentuk rusak %j → belum diatur', (metadata) => {
    expect(snackLimitFrom(metadata)).toBeNull();
  });
});

describe('snackLimitSchema', () => {
  it('menolak nominal 0 dan id yang bukan uuid', () => {
    expect(snackLimitSchema.safeParse({ amount: 0, excluded: [] }).success).toBe(false);
    expect(snackLimitSchema.safeParse({ amount: 1000, excluded: ['kos'] }).success).toBe(false);
  });
});

describe('defaultExcluded', () => {
  const cat = (id: string, name: string, o: Partial<CategoryRow> = {}): CategoryRow => ({
    id, kind: 'expense', name, sort_order: 0, system_key: null, ...o,
  });

  it('Kos, Kuliah, dan Biaya admin; sisanya dihitung', () => {
    const categories = [
      cat('1', 'Makan & Minum'),
      cat('2', 'Kos'),
      cat('3', ' kuliah '),
      cat('4', 'Ongkos transfer', { system_key: 'admin_fee' }),
      cat('5', 'Kuliah', { kind: 'income' }),
      cat('6', 'Kosmetik'),
    ];
    expect(defaultExcluded(categories)).toEqual(['2', '3', '4']);
  });
});
