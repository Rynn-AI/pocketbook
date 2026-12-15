'use client';

import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import { formatAmountField, parseRupiahInput } from '@/lib/money/format';
import { defaultExcluded, type SnackLimit } from '@/lib/money/snack-limit';
import type { CategoryRow } from '@/lib/money/types';
import { updateSnackLimit } from '@/lib/profile/actions';

/** Batas jajan per bulan dan kategori pengeluaran yang dihitung; sisanya tampil di Beranda. */
export function SnackLimitForm({
  limit,
  categories,
}: {
  limit: SnackLimit | null;
  /** Hanya kategori pengeluaran. */
  categories: CategoryRow[];
}) {
  const id = useId();
  const [amount, setAmount] = useState(limit?.amount ? formatAmountField(limit.amount) : '');
  const [excluded, setExcluded] = useState(() => new Set(limit?.excluded ?? defaultExcluded(categories)));
  const [saved, setSaved] = useState(false);
  const { run, pending, error, setError } = useAction();

  function toggle(categoryId: string) {
    setSaved(false);
    setExcluded((prev) => {
      const next = new Set(prev);
      if (!next.delete(categoryId)) next.add(categoryId);
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    const value = amount.trim() === '' ? null : parseRupiahInput(amount);
    if (amount.trim() !== '' && value === null) {
      setError('Nominal tidak valid. Contoh: 800.000, atau kosongkan untuk mematikan.');
      return;
    }
    // Hanya kategori yang masih ada, jadi id kategori yang sudah dihapus ikut bersih.
    const excludedIds = categories.filter((c) => excluded.has(c.id)).map((c) => c.id);
    if (value !== null && excludedIds.length === categories.length) {
      setError('Pilih minimal satu kategori.');
      return;
    }
    run(() => updateSnackLimit({ amount: value, excluded: excludedIds }), () => setSaved(true));
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-amount`}>Batas per bulan</Label>
        <Input
          id={`${id}-amount`}
          value={amount}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Belum diisi, misalnya 800.000"
          aria-describedby={`${id}-hint`}
          onChange={(e) => {
            setAmount(e.target.value);
            setSaved(false);
          }}
        />
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          Sisanya tampil di Beranda. Kosongkan untuk mematikan.
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Kategori yang dihitung</legend>
        <div className="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-3">
          {categories.map((c) => (
            <label key={c.id} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={!excluded.has(c.id)}
                onChange={() => toggle(c.id)}
                className="size-5 shrink-0 accent-primary-ink"
              />
              <span className="min-w-0 break-words">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Button type="submit" disabled={pending}>
        Simpan batas jajan
      </Button>
      {saved && (
        <p role="status" className="text-sm font-medium text-primary-ink">
          Tersimpan.
        </p>
      )}
      <FormError message={error} />
    </form>
  );
}
