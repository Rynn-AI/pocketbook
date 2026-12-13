'use client';

import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import { createWallet, createWalletGroup } from '@/lib/money/actions';
import type { WalletGroupRow } from '@/lib/money/types';
import { WalletForm } from './wallet-form';

export function AddWalletForm({ groups }: { groups: WalletGroupRow[] }) {
  return <WalletForm groups={groups} submitLabel="Tambah dompet" onSubmit={createWallet} />;
}

export function AddGroupForm() {
  const [name, setName] = useState('');
  const { run, pending, error } = useAction();

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createWalletGroup({ name }), () => setName(''));
      }}
    >
      <Label htmlFor="new-group">Nama grup baru</Label>
      <div className="flex gap-2">
        <Input id="new-group" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} required />
        <Button type="submit" disabled={pending}>
          Tambah grup
        </Button>
      </div>
      <FormError message={error} />
    </form>
  );
}
