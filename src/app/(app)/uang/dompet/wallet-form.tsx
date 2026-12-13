'use client';

import { Check } from 'lucide-react';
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
import { cn } from '@/lib/utils';

/** Warna pilihan, diambil dari warna uang kertas Rupiah. */
const BANKNOTE_COLORS = [
  { hex: '#d64545', label: 'Merah, seperti Rp100.000' },
  { hex: '#2f6fd6', label: 'Biru, seperti Rp50.000' },
  { hex: '#2f9e5a', label: 'Hijau, seperti Rp20.000' },
  { hex: '#7c4dcc', label: 'Ungu, seperti Rp10.000' },
  { hex: '#a0703f', label: 'Cokelat, seperti Rp5.000' },
  { hex: '#6b7a90', label: 'Abu-abu, seperti Rp2.000' },
  { hex: '#0f8f8a', label: 'Hijau toska, seperti Rp1.000' },
] as const;

// Bawaan hijau (Rp20.000), serasi dengan tema krem-sage.
const DEFAULT_COLOR = BANKNOTE_COLORS[2].hex;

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
  const isPreset = BANKNOTE_COLORS.some((c) => c.hex === color.toLowerCase());

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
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
      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 text-sm font-medium">Warna</legend>
        <div className="flex flex-wrap items-center gap-2">
          {BANKNOTE_COLORS.map((c) => {
            const picked = color.toLowerCase() === c.hex;
            return (
              <button
                key={c.hex}
                type="button"
                aria-label={c.label}
                aria-pressed={picked}
                onClick={() => setColor(c.hex)}
                className={cn(
                  'grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-card transition-transform outline-none active:scale-90 focus-visible:ring-3 focus-visible:ring-ring',
                  picked && 'ring-2 ring-foreground',
                )}
                style={{ backgroundColor: c.hex }}
              >
                {picked && <Check className="size-4 text-white" aria-hidden="true" />}
              </button>
            );
          })}
          <label
            className={cn(
              'relative grid size-9 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-foreground/30 text-xs text-muted-foreground ring-offset-2 ring-offset-card focus-within:ring-3 focus-within:ring-ring',
              !isPreset && 'border-solid ring-2 ring-foreground',
            )}
            style={!isPreset ? { backgroundColor: color } : undefined}
          >
            <span className="sr-only">Warna lain</span>
            {isPreset && <span aria-hidden="true">+</span>}
            <input
              id={`${id}-color`}
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>
      </fieldset>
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
