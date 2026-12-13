'use client';

import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { useAction } from '@/components/use-action';
import { setWalletArchived, updateWallet } from '@/lib/money/actions';
import { formatRupiah } from '@/lib/money/format';
import type { WalletGroupRow, WalletRow } from '@/lib/money/types';
import { WalletForm } from './wallet-form';

export function WalletItem({
  wallet,
  balance,
  groups,
}: {
  wallet: WalletRow;
  balance: number;
  groups: WalletGroupRow[];
}) {
  const [editing, setEditing] = useState(false);
  const { run, pending, error } = useAction();

  if (editing) {
    return (
      <li className="rounded-lg border p-3">
        <WalletForm
          groups={groups}
          initial={{
            name: wallet.name,
            groupId: wallet.group_id,
            initialBalance: wallet.initial_balance,
            color: wallet.color,
          }}
          submitLabel="Simpan"
          onSubmit={(input) => updateWallet(wallet.id, input)}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: wallet.color ?? 'var(--muted-foreground)' }}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 truncate">{wallet.name}</span>
      <span className={balance < 0 ? 'font-medium text-destructive tabular-nums' : 'font-medium tabular-nums'}>
        {formatRupiah(balance)}
      </span>
      <div className="flex w-full justify-end gap-1 sm:w-auto">
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => run(() => setWalletArchived(wallet.id, !wallet.archived))}
        >
          {wallet.archived ? 'Aktifkan' : 'Arsipkan'}
        </Button>
      </div>
      <div className="w-full">
        <FormError message={error} />
      </div>
    </li>
  );
}
