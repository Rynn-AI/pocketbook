'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FormError } from '@/components/form-error';
import { CategoryGlyph } from '@/components/money/category-icon';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ActionResult } from '@/lib/money/actions';
import type { Favorite } from '@/lib/money/favorites';
import { formatAmountField, formatShortRupiah, parseRupiahInput } from '@/lib/money/format';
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
  /** `id` (bila ada) dipakai tombol Batalkan setelah favorit diketuk. */
  onSubmit: (input: TransactionInput) => Promise<ActionResult & { id?: string }>;
  /** Jajan yang sering dicatat (catat cepat, tab Pengeluaran): sekali ketuk langsung tersimpan. */
  favorites?: Favorite[];
  /** Hapus transaksi yang baru tersimpan lewat favorit. */
  onUndo?: (id: string) => Promise<ActionResult>;
  /** Hari ini di WIB, dihitung di server lewat todayJakarta(). */
  today: string;
  /** Mode edit: nilai awal form. */
  initial?: TransactionInput;
  submitLabel?: string;
}

// Berapa lama "Tersimpan · Batalkan" dan "Dibatalkan" tampil setelah tombol favorit diketuk.
const UNDO_MS = 6000;
const UNDONE_MS = 3000;

/** Hasil ketukan favorit terakhir, tampil di samping judul "Sering dicatat". */
type QuickStatus =
  | { state: 'saved'; name: string; id: string | null }
  | { state: 'undone'; name: string }
  | { state: 'error'; text: string };

const QUICK_TONE: Record<QuickStatus['state'], string> = {
  saved: 'bg-income/12 text-income',
  undone: 'bg-foreground/8 text-muted-foreground',
  error: 'bg-destructive/10 text-destructive',
};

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
  favorites = [],
  onUndo,
}: QuickAddFormProps) {
  const [kind, setKind] = useState<TxKind>(initial?.kind ?? 'expense');
  const [amount, setAmount] = useState(initial ? formatAmountField(initial.amount) : '');
  // null = ikut `defaults` terbaru dari server (kebiasaan di jam ini), seperti pickedDate: tidak basi
  // kalau Catat disimpan (Activity) lalu dibuka lagi berjam-jam kemudian.
  const [pickedCategory, setPickedCategory] = useState<string | null>(
    initial && initial.kind !== 'transfer' ? initial.categoryId : null,
  );
  const categoryId = pickedCategory ?? defaults[kind === 'income' ? 'income' : 'expense'].categoryId;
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

  const [quick, setQuick] = useState<QuickStatus | null>(null);
  const [undoing, setUndoing] = useState(false);
  const quickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Urutan tombol favorit dibekukan setelah ketukan pertama, supaya hitungan baru dari server
  // (setelah simpan/batal) tidak menggeser tombol di bawah jari. Dilepas saat halaman ditinggal.
  const [frozen, setFrozen] = useState<Favorite[] | null>(null);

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
      setPickedCategory(null);
      setSaved(false);
      setQuick(null);
      setFrozen(null);
      if (quickTimer.current) clearTimeout(quickTimer.current);
    };
  }, [initial]);

  /** Tampilkan hasil favorit; tanpa `ms` tetap tampil sampai ketukan berikutnya (untuk pesan gagal). */
  function showQuick(next: QuickStatus | null, ms?: number) {
    if (quickTimer.current) clearTimeout(quickTimer.current);
    quickTimer.current = null;
    setQuick(next);
    if (next && ms) quickTimer.current = setTimeout(() => setQuick(null), ms);
  }

  const favoriteItems = useMemo(() => {
    const shown = frozen
      ? [
          ...frozen.map((f) => favorites.find((x) => x.key === f.key) ?? f),
          ...favorites.filter((f) => !frozen.some((x) => x.key === f.key)),
        ]
      : favorites;
    const categoryName = (f: Favorite) => categories.find((c) => c.id === f.categoryId)?.name;
    const labelOf = (name: string, f: Favorite) =>
      [name, formatShortRupiah(f.amount), wallets.find((w) => w.id === f.walletId)?.name].filter(Boolean).join(' · ');
    const base = shown.map((f) => {
      const name = f.note ?? categoryName(f) ?? 'Jajan';
      return { f, name, label: labelOf(name, f) };
    });
    // Label kembar (catatan, nominal, dan dompet sama, kategori beda) → tambahkan nama kategori.
    return base.map((item) => {
      if (base.filter((o) => o.label === item.label).length < 2) return item;
      const name = `${item.name} (${categoryName(item.f) ?? 'Jajan'})`;
      return { ...item, name, label: labelOf(name, item.f) };
    });
  }, [frozen, favorites, categories, wallets]);

  /** Favorit: simpan pengeluaran itu untuk hari ini tanpa mengisi form. */
  async function quickSave(f: Favorite, name: string) {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError(null);
    setSaved(false);
    // Hasil ketukan sebelumnya (dan tombol Batalkan-nya) hilang begitu ketukan baru dimulai.
    showQuick(null);
    if (!frozen) setFrozen(favoriteItems.map((item) => item.f));
    const input: TransactionInput = {
      kind: 'expense',
      amount: f.amount,
      walletId: f.walletId,
      categoryId: f.categoryId,
      occurredOn: today,
      ...(f.note ? { note: f.note } : {}),
    };
    try {
      const result = await onSubmit(input);
      if (result.ok) showQuick({ state: 'saved', name, id: result.id ?? null }, UNDO_MS);
      else showQuick({ state: 'error', text: `Gagal menyimpan ${name}, coba lagi.` });
    } catch {
      showQuick({ state: 'error', text: `Gagal menyimpan ${name}, coba lagi.` });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  async function undoQuick() {
    if (quick?.state !== 'saved' || !quick.id || !onUndo || undoing) return;
    const { name, id } = quick;
    setUndoing(true);
    try {
      const result = await onUndo(id);
      if (result.ok) showQuick({ state: 'undone', name }, UNDONE_MS);
      else showQuick({ state: 'error', text: `Gagal membatalkan ${name}, coba lagi.` });
    } catch {
      showQuick({ state: 'error', text: `Gagal membatalkan ${name}, coba lagi.` });
    } finally {
      setUndoing(false);
    }
  }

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
      setPickedCategory(null);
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
          // "Pilihan tetap" untuk transaksi berikutnya, walau default dari server berganti.
          if (kind !== 'transfer') setPickedCategory(categoryId);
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

      {!initial && kind === 'expense' && favoriteItems.length > 0 && (
        <div className="space-y-2">
          {/* Hasil ketukan tampil sebaris dengan judul: tinggi tetap, form di bawahnya tidak bergeser. */}
          <div className="flex h-9 items-center justify-between gap-3">
            <p id="qa-favorites" className="shrink-0 text-sm font-medium text-muted-foreground">
              Sering dicatat
            </p>
            <div role="status" className="flex min-w-0 justify-end">
              {quick && (
                <span
                  className={cn(
                    'inline-flex h-9 min-w-0 items-center overflow-hidden rounded-full text-sm font-semibold animate-in fade-in zoom-in-95 motion-reduce:animate-none',
                    QUICK_TONE[quick.state],
                  )}
                >
                  <span className="truncate px-3.5">
                    {quick.state === 'saved'
                      ? `Tersimpan: ${quick.name}`
                      : quick.state === 'undone'
                        ? `Dibatalkan: ${quick.name}`
                        : quick.text}
                  </span>
                  {quick.state === 'saved' && quick.id && onUndo && (
                    <button
                      type="button"
                      disabled={undoing}
                      onClick={() => void undoQuick()}
                      className="h-full shrink-0 border-l border-income/25 px-3.5 underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset disabled:opacity-60"
                    >
                      Batalkan
                    </button>
                  )}
                </span>
              )}
            </div>
          </div>
          <div role="group" aria-labelledby="qa-favorites" className="flex flex-wrap gap-2">
            {favoriteItems.map(({ f, name, label }) => (
              <button
                key={f.key}
                type="button"
                disabled={pending}
                onClick={() => void quickSave(f, name)}
                className="inline-flex h-10 max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium transition-[background-color,scale] outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] disabled:opacity-60"
              >
                <CategoryGlyph
                  name={categories.find((c) => c.id === f.categoryId)?.name}
                  kind="expense"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor="qa-amount" className="text-muted-foreground">
          Nominal
        </Label>
        <div
          className={cn(
            'flex items-baseline gap-2 border-b-2 border-foreground/15 pb-1 transition-colors',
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
            className="w-full min-w-0 bg-transparent py-1 text-[2.75rem] leading-tight font-extrabold tracking-[-0.03em] tabular-nums outline-none placeholder:text-foreground/20"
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
                  onClick={() => setPickedCategory(c.id)}
                  className={cn(
                    'inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    picked
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card hover:bg-accent',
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
