'use client';

import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { banknoteBackground, Guilloche } from '@/components/money/banknote-card';
import { Button } from '@/components/ui/button';
import { useAction } from '@/components/use-action';
import { setWalletArchived, updateWallet } from '@/lib/money/actions';
import { formatRupiah } from '@/lib/money/format';
import type { WalletGroupRow, WalletRow } from '@/lib/money/types';
import { cn } from '@/lib/utils';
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
      <li className="rounded-2xl bg-white/[0.03] p-3">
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
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-2 py-2">
      {/* Uang kertas mini sebagai penanda warna dompet. */}
      <span
        aria-hidden="true"
        className="relative isolate h-8 w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-white/12"
        style={{ background: banknoteBackground(wallet.color) }}
      >
        <Guilloche className="-z-10 opacity-30" />
      </span>
      <span className={cn('min-w-0 flex-1 truncate font-medium', wallet.archived && 'text-muted-foreground')}>
        {wallet.name}
      </span>
      <span className={cn('font-semibold tabular-nums', balance < 0 && 'text-expense')}>{formatRupiah(balance)}</span>
      <div className="flex w-full justify-end gap-1 sm:w-auto">
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
          <Pencil aria-hidden="true" />
          Edit
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => run(() => setWalletArchived(wallet.id, !wallet.archived))}
        >
          {wallet.archived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
          {wallet.archived ? 'Aktifkan' : 'Arsipkan'}
        </Button>
      </div>
      <div className="w-full">
        <FormError message={error} />
      </div>
    </li>
  );
}
