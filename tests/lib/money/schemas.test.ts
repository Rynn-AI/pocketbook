import { nameInputSchema, transactionInputSchema, walletInputSchema } from '@/lib/money/schemas';

const W1 = '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a01';
const W2 = '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a02';
const C1 = '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a03';

function firstError(input: unknown) {
  const r = transactionInputSchema.safeParse(input);
  return r.success ? null : r.error.issues[0].message;
}

describe('transactionInputSchema', () => {
  const expense = { kind: 'expense', amount: 15000, walletId: W1, categoryId: C1, occurredOn: '2026-12-13' };

  it('transfer ke dompet yang sama ditolak', () =>
    expect(firstError({ kind: 'transfer', amount: 1000, walletId: W1, toWalletId: W1, occurredOn: '2026-12-13' }))
      .toBe('Dompet asal dan tujuan harus berbeda'));

  it('nominal 0 ditolak', () => expect(firstError({ ...expense, amount: 0 })).toBe('Nominal harus lebih dari 0'));

  it('pengeluaran tanpa kategori ditolak', () => {
    const noCategory: Record<string, unknown> = { ...expense };
    delete noCategory.categoryId;
    expect(firstError(noCategory)).toBe('Pilih kategori');
  });

  it('format tanggal salah ditolak', () => expect(firstError({ ...expense, occurredOn: '13-12-2026' })).not.toBeNull());

  it('pengeluaran valid lolos', () => expect(transactionInputSchema.safeParse(expense).success).toBe(true));

  it('transfer valid dengan biaya admin lolos', () =>
    expect(transactionInputSchema.safeParse({
      kind: 'transfer', amount: 200000, walletId: W1, toWalletId: W2, occurredOn: '2026-12-13', fee: 2500,
    }).success).toBe(true));

  it('catatan > 200 karakter ditolak', () => expect(firstError({ ...expense, note: 'x'.repeat(201) })).not.toBeNull());
});

describe('walletInputSchema & nameInputSchema', () => {
  it('saldo awal boleh negatif atau 0', () => {
    expect(walletInputSchema.safeParse({ name: 'BCA', groupId: W1, initialBalance: -5000 }).success).toBe(true);
    expect(walletInputSchema.safeParse({ name: 'BCA', groupId: W1, initialBalance: 0 }).success).toBe(true);
  });
  it('nama kosong setelah trim ditolak', () => expect(nameInputSchema.safeParse({ name: '   ' }).success).toBe(false));
  it('nama > 40 karakter ditolak', () => expect(nameInputSchema.safeParse({ name: 'x'.repeat(41) }).success).toBe(false));
  it('nama di-trim', () => expect(nameInputSchema.parse({ name: '  Laundry ' }).name).toBe('Laundry'));
});
