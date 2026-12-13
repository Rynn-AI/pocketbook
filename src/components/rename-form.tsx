'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ActionResult } from '@/lib/money/actions';
import { FormError } from './form-error';
import { useAction } from './use-action';

/** Nama dengan tombol "Ubah nama" yang berubah jadi form kecil. */
export function RenameForm({
  name,
  label,
  onRename,
}: {
  name: string;
  label: string;
  onRename: (input: { name: string }) => Promise<ActionResult>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const { run, pending, error } = useAction();

  if (!editing) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => { setValue(name); setEditing(true); }}>
        Ubah nama
      </Button>
    );
  }

  return (
    <form
      className="flex w-full flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => onRename({ name: value }), () => setEditing(false));
      }}
    >
      <Input
        aria-label={label}
        value={value}
        maxLength={40}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 min-w-0 flex-1"
        autoFocus
      />
      <Button type="submit" size="sm" disabled={pending}>
        Simpan
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
        Batal
      </Button>
      <div className="w-full">
        <FormError message={error} />
      </div>
    </form>
  );
}
