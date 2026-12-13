import { z } from 'zod';

const MSG = {
  amount: 'Nominal harus lebih dari 0',
  wallet: 'Pilih dompet',
  toWallet: 'Pilih dompet tujuan',
  category: 'Pilih kategori',
  date: 'Tanggal tidak valid',
  note: 'Catatan maksimal 200 karakter',
  sameWallet: 'Dompet asal dan tujuan harus berbeda',
  fee: 'Biaya admin tidak valid',
  name: 'Nama wajib diisi (maksimal 40 karakter)',
  balance: 'Saldo awal harus bilangan bulat',
} as const;

const amount = z.number({ error: MSG.amount }).int({ error: MSG.amount }).positive({ error: MSG.amount });
const walletId = z.uuid({ error: MSG.wallet });
const occurredOn = z.iso.date({ error: MSG.date });
const note = z.string().max(200, { error: MSG.note }).optional();

const incomeExpenseBase = {
  amount,
  walletId,
  categoryId: z.uuid({ error: MSG.category }),
  occurredOn,
  note,
};

const incomeSchema = z.object({ kind: z.literal('income'), ...incomeExpenseBase });
const expenseSchema = z.object({ kind: z.literal('expense'), ...incomeExpenseBase });
const transferSchema = z.object({
  kind: z.literal('transfer'),
  amount,
  walletId,
  toWalletId: z.uuid({ error: MSG.toWallet }),
  occurredOn,
  note,
  fee: z.number({ error: MSG.fee }).int({ error: MSG.fee }).min(0, { error: MSG.fee }).optional(),
});

export const transactionInputSchema = z
  .discriminatedUnion('kind', [incomeSchema, expenseSchema, transferSchema])
  .superRefine((value, ctx) => {
    if (value.kind === 'transfer' && value.toWalletId === value.walletId) {
      ctx.addIssue({ code: 'custom', message: MSG.sameWallet, path: ['toWalletId'] });
    }
  });

export type TransactionInput = z.infer<typeof transactionInputSchema>;

const name = z.string().trim().min(1, { error: MSG.name }).max(40, { error: MSG.name });

/** Dompet. Saldo awal boleh 0 atau negatif (misalnya utang). */
export const walletInputSchema = z.object({
  name,
  groupId: z.uuid({ error: 'Pilih grup' }),
  initialBalance: z.number({ error: MSG.balance }).int({ error: MSG.balance }),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, { error: 'Warna tidak valid' })
    .optional(),
});

export type WalletInput = z.infer<typeof walletInputSchema>;

/** Nama grup dompet dan kategori. */
export const nameInputSchema = z.object({ name });

export type NameInput = z.infer<typeof nameInputSchema>;
