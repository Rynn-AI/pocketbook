'use client';

import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAction } from '@/components/use-action';
import { createCategory } from '@/lib/money/actions';
import type { CategoryKind } from '@/lib/money/types';

export function AddCategoryForm({ kind }: { kind: CategoryKind }) {
  const [name, setName] = useState('');
  const { run, pending, error } = useAction();
  const label = kind === 'expense' ? 'Kategori pengeluaran baru' : 'Kategori pemasukan baru';

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createCategory(kind, { name }), () => setName(''));
      }}
    >
      <div className="flex gap-2">
        <Input
          aria-label={label}
          placeholder={label}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Button type="submit" disabled={pending}>
          Tambah
        </Button>
      </div>
      <FormError message={error} />
    </form>
  );
}
