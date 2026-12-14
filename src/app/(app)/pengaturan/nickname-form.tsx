'use client';

import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import { updateNickname } from '@/lib/profile/actions';
import { NICKNAME_MAX } from '@/lib/profile/nickname';

/** Nama panggilan untuk sapaan di Beranda. */
export function NicknameForm({ nickname }: { nickname: string | null }) {
  const id = useId();
  const [value, setValue] = useState(nickname ?? '');
  const [saved, setSaved] = useState(false);
  const { run, pending, error } = useAction();

  return (
    <form
      className="space-y-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(false);
        run(() => updateNickname({ nickname: value }), () => setSaved(true));
      }}
    >
      <Label htmlFor={id}>Nama panggilan</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          maxLength={NICKNAME_MAX}
          placeholder="Belum diisi"
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          className="min-w-0 flex-1"
        />
        <Button type="submit" disabled={pending}>
          Simpan
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Dipakai untuk sapaan di Beranda.</p>
      {saved && (
        <p role="status" className="text-sm font-medium text-primary-ink">
          Tersimpan.
        </p>
      )}
      <FormError message={error} />
    </form>
  );
}
