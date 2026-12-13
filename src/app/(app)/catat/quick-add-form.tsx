'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FormError } from '@/components/form-error';
import { CategoryGlyph } from '@/components/money/category-icon';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ActionResult } from '@/lib/money/actions';
import { formatAmountField, parseRupiahInput } from '@/lib/money/format';
import type { TransactionInput } from '@/lib/money/schemas';
import type { CategoryRow, TxKind, WalletRow } from '@/lib/money/types';
import { cn } from '@/lib/utils';

type Defaults = Record<'income' | 'expense', { walletId: string | null; categoryId: string | null }>;

const KIND_TABS: { kind: TxKind; label: string }[] = [
  { kind: 'expense', label: 'Pengeluaran' },
  { kind: 'income', label: 'Pemasukan' },
  { kind: 'transfer', label: 'Transfer' },
];

/** Warna jenis transaksi: keluar merah muda, masuk hijau, pindah biru. */
const KIND_ACTIVE: Record<TxKind, string> = {
  expense: 'bg-expense/15 text-expense',
  income: 'bg-income/15 text-income',
  transfer: 'bg-transfer/15 text-transfer',
};
const KIND_UNDERLINE: Record<TxKind, string> = {
  expense: 'focus-within:border-expense',
  income: 'focus-within:border-income',
  transfer: 'focus-within:border-transfer',
};

export interface QuickAddFormProps {
  /** Hanya dompet yang tidak diarsipkan. */
  wallets: WalletRow[];
  categories: CategoryRow[];
  defaults: Defaults;
  onSubmit: (input: TransactionInput) => Promise<ActionResult>;
  /** Hari ini di WIB, dihitung di server lewat todayJakarta(). */
  today: string;
  /** Mode edit: nilai awal form. */
  initial?: TransactionInput;
  submitLabel?: string;
}

function otherWallet(wallets: WalletRow[], not: string | null): string {
  return wallets.find((w) => w.id !== not)?.id ?? '';
}

export function QuickAddForm({
  wallets,
  categories,
  defaults,
  onSubmit,
  today,
  initial,
  submitLabel = 'Simpan',
}: QuickAddFormProps) {
  const [kind, setKind] = useState<TxKind>(initial?.kind ?? 'expense');
  const [amount, setAmount] = useState(initial ? formatAmountField(initial.amount) : '');
  const [categoryId, setCategoryId] = useState<string | null>(
    initial ? (initial.kind === 'transfer' ? defaults.expense.categoryId : initial.categoryId) : defaults.expense.categoryId,
  );
  const [walletId, setWalletId] = useState(
    initial?.walletId ?? defaults.expense.walletId ?? wallets[0]?.id ?? '',
  );
  const [toWalletId, setToWalletId] = useState(() =>
    initial?.kind === 'transfer' ? initial.toWalletId : otherWallet(wallets, walletId),
  );
  const [fee, setFee] = useState(
    initial?.kind === 'transfer' && initial.fee ? formatAmountField(initial.fee) : '',
  );
  // null = "hari ini": selalu ikut prop `today` terbaru dari server, jadi tanggal tidak
  // basi kalau halaman disimpan (Activity/cacheComponents) melewati tengah malam.
  const [pickedDate, setPickedDate] = useState<string | null>(initial?.occurredOn ?? null);
  const occurredOn = pickedDate ?? today;
  const [note, setNote] = useState(initial?.note ?? '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const amountRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  useEffect(() => {
    amountRef.current?.focus();
  }, []);

  // Catat cepat yang disembunyikan (Activity) lalu dibuka lagi mulai bersih: tanggal hari ini,
  // tanpa "Tersimpan ✓" lama. Cleanup ini jalan saat halaman disembunyikan.
  useLayoutEffect(() => {
    if (initial) return;
    return () => {
      setPickedDate(null);
      setSaved(false);
    };
  }, [initial]);

  const kindCategories = useMemo(
    () =>
      kind === 'transfer'
        ? []
        : categories.filter((c) => c.kind === kind).sort((a, b) => a.sort_order - b.sort_order),
    [categories, kind],
  );

  function switchKind(next: TxKind) {
    if (next === kind) return;
    setKind(next);
    setError(null);
    setSaved(false);
    if (next === 'transfer') {
      if (toWalletId === walletId || !toWalletId) setToWalletId(otherWallet(wallets, walletId));
    } else {
      setCategoryId(defaults[next].categoryId);
      if (defaults[next].walletId) setWalletId(defaults[next].walletId);
    }
    amountRef.current?.focus();
  }

  function buildInput(): TransactionInput | string {
    const parsedAmount = parseRupiahInput(amount);
    if (parsedAmount === null) return 'Nominal tidak valid';
    if (!walletId) return 'Pilih dompet';
    const trimmedNote = note.trim();
    const noteField = trimmedNote ? { note: trimmedNote } : {};

    if (kind === 'transfer') {
      if (!toWalletId) return 'Pilih dompet tujuan';
      if (toWalletId === walletId) return 'Dompet asal dan tujuan harus berbeda';
      let feeField = {};
      if (fee.trim() && fee.trim() !== '0') {
        const parsedFee = parseRupiahInput(fee);
        if (parsedFee === null) return 'Biaya admin tidak valid';
        feeField = { fee: parsedFee };
      }
      return { kind, amount: parsedAmount, walletId, toWalletId, occurredOn, ...noteField, ...feeField };
    }

    if (!categoryId) return 'Pilih kategori';
    return { kind, amount: parsedAmount, walletId, categoryId, occurredOn, ...noteField };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    setSaved(false);

    const input = buildInput();
    if (typeof input === 'string') {
      setError(input);
      return;
    }

    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await onSubmit(input);
      if (result.ok) {
        if (!initial) {
          // Catat cepat: siap untuk transaksi berikutnya. Mode edit tetap menampilkan nilai yang disimpan.
          setAmount('');
          setNote('');
          setFee('');
          setPickedDate(null);
          setSaved(true);
          amountRef.current?.focus();
        }
      } else {
        setError(result.error);
      }
    } catch {
      setError('Gagal menyimpan, coba lagi.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid grid-cols-3 gap-1 rounded-2xl border bg-card/60 p-1" role="group" aria-label="Jenis transaksi">
        {KIND_TABS.map((t) => (
          <button
            key={t.kind}
            type="button"
            aria-pressed={kind === t.kind}
            onClick={() => switchKind(t.kind)}
            className={cn(
              'h-11 rounded-xl text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              kind === t.kind ? KIND_ACTIVE[t.kind] : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <Label htmlFor="qa-amount" className="text-muted-foreground">
          Nominal
        </Label>
        <div
          className={cn(
            'flex items-baseline gap-2 border-b-2 border-white/10 pb-1 transition-colors',
            KIND_UNDERLINE[kind],
          )}
        >
          <span className="text-2xl font-bold text-muted-foreground">Rp</span>
          <input
            id="qa-amount"
            ref={amountRef}
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setSaved(false);
            }}
            className="w-full min-w-0 bg-transparent py-1 text-[2.75rem] leading-tight font-extrabold tracking-[-0.03em] tabular-nums outline-none placeholder:text-white/15"
          />
        </div>
      </div>

      {kind !== 'transfer' && (
        <fieldset className="space-y-2.5">
          <legend className="mb-2.5 text-sm font-medium">Kategori</legend>
          <div className="flex flex-wrap gap-2">
            {kindCategories.map((c) => {
              const picked = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => setCategoryId(c.id)}
                  className={cn(
                    'inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    picked
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-white/[0.03] hover:bg-white/[0.07]',
                  )}
                >
                  <CategoryGlyph name={c.name} kind={kind} className={cn('size-4', !picked && 'text-muted-foreground')} />
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="qa-wallet">{kind === 'transfer' ? 'Dari dompet' : 'Dompet'}</Label>
          <NativeSelect id="qa-wallet" value={walletId} onChange={(e) => setWalletId(e.target.value)}>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </NativeSelect>
        </div>

        {kind === 'transfer' && (
          <div className="space-y-1.5">
            <Label htmlFor="qa-to-wallet">Ke dompet</Label>
            <NativeSelect id="qa-to-wallet" value={toWalletId} onChange={(e) => setToWalletId(e.target.value)}>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}

        {kind === 'transfer' && (
          <div className="space-y-1.5">
            <Label htmlFor="qa-fee">Biaya admin (opsional)</Label>
            <Input
              id="qa-fee"
              inputMode="numeric"
              placeholder="0"
              value={fee}
              onChange={(e) => setFee(e.target.value)}            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="qa-date">Tanggal</Label>
          <Input
            id="qa-date"
            type="date"
            value={occurredOn}
            onChange={(e) => setPickedDate(e.target.value || null)}          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="qa-note">Catatan (opsional)</Label>
          <Input
            id="qa-note"
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}          />
        </div>
      </div>

      <FormError message={error} />
      {saved && (
        <p
          role="status"
          className="inline-flex h-9 items-center rounded-full bg-income/12 px-3.5 text-sm font-semibold text-income animate-in fade-in zoom-in-95 motion-reduce:animate-none"
        >
          Tersimpan ✓
        </p>
      )}

      <Button type="submit" size="lg" className="h-14 w-full text-base font-bold" disabled={pending}>
        {pending ? 'Menyimpan…' : submitLabel}
      </Button>
    </form>
  );
}
