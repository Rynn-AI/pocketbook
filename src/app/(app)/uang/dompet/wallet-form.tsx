'use client';

import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import type { ActionResult } from '@/lib/money/actions';
import { parseBalanceInput } from '@/lib/money/format';
import type { WalletInput } from '@/lib/money/schemas';
import type { WalletGroupRow } from '@/lib/money/types';

const DEFAULT_COLOR = '#0f766e';

function formatBalanceField(n: number): string {
  if (n === 0) return '';
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function WalletForm({
  groups,
  initial,
  submitLabel,
  onSubmit,
  onDone,
  onCancel,
}: {
  groups: WalletGroupRow[];
  initial?: { name: string; groupId: string; initialBalance: number; color: string | null };
  submitLabel: string;
  onSubmit: (input: WalletInput) => Promise<ActionResult>;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [groupId, setGroupId] = useState(initial?.groupId ?? groups[0]?.id ?? '');
  const [balance, setBalance] = useState(formatBalanceField(initial?.initialBalance ?? 0));
  const [color, setColor] = useState(initial?.color ?? DEFAULT_COLOR);
  const { run, pending, error, setError } = useAction();

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const initialBalance = parseBalanceInput(balance);
        if (initialBalance === null) {
          setError('Saldo awal tidak valid');
          return;
        }
        run(
          () => onSubmit({ name, groupId, initialBalance, color }),
          () => {
            if (!initial) {
              setName('');
              setBalance('');
            }
            onDone?.();
          },
        );
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Nama dompet</Label>
        <Input id={`${id}-name`} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-group`}>Grup</Label>
        <NativeSelect id={`${id}-group`} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-balance`}>Saldo awal</Label>
        <Input
          id={`${id}-balance`}
          inputMode="numeric"
          placeholder="0"
          value={balance}
          onChange={(e) => setBalance(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-color`}>Warna</Label>
        <input
          id={`${id}-color`}
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-10 w-16 cursor-pointer rounded-lg border border-input bg-background p-1"
        />
      </div>
      <div className="flex items-center gap-2 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Batal
          </Button>
        )}
      </div>
      <div className="sm:col-span-2">
        <FormError message={error} />
      </div>
    </form>
  );
}
