'use client';

import { CalendarCheck, Pencil, Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import type { ActionResult } from '@/lib/action-result';
import { createSemester, setActiveSemester, updateSemester } from '@/lib/kuliah/actions';
import type { SemesterInputValue } from '@/lib/kuliah/schemas';
import { formatDateRange } from '@/lib/kuliah/time';
import type { SemesterBreakRow, SemesterRow } from '@/lib/kuliah/types';

type BreakField = { key: number; startsOn: string; endsOn: string; label: string };

let nextKey = 0;
const newBreak = (b?: Partial<BreakField>): BreakField => ({
  key: nextKey++,
  startsOn: b?.startsOn ?? '',
  endsOn: b?.endsOn ?? '',
  label: b?.label ?? '',
});

export function SemesterForm({
  initial,
  submitLabel,
  onSubmit,
  onDone,
  onCancel,
}: {
  initial?: { name: string; startsOn: string; endsOn: string; breaks: { startsOn: string; endsOn: string; label: string }[] };
  submitLabel: string;
  onSubmit: (input: SemesterInputValue) => Promise<ActionResult>;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [startsOn, setStartsOn] = useState(initial?.startsOn ?? '');
  const [endsOn, setEndsOn] = useState(initial?.endsOn ?? '');
  const [breaks, setBreaks] = useState<BreakField[]>(() => (initial?.breaks ?? []).map((b) => newBreak(b)));
  const { run, pending, error } = useAction();

  const setBreak = (key: number, patch: Partial<BreakField>) =>
    setBreaks((list) => list.map((b) => (b.key === key ? { ...b, ...patch } : b)));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            onSubmit({
              name,
              startsOn,
              endsOn,
              breaks: breaks.map((b) => ({ startsOn: b.startsOn, endsOn: b.endsOn, label: b.label })),
            }),
          () => {
            if (!initial) {
              setName('');
              setStartsOn('');
              setEndsOn('');
              setBreaks([]);
            }
            onDone?.();
          },
        );
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Nama semester</Label>
        <Input
          id={`${id}-name`}
          value={name}
          maxLength={40}
          placeholder="Ganjil 2026/2027"
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-start`}>Mulai</Label>
          <Input id={`${id}-start`} type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-end`}>Selesai</Label>
          <Input id={`${id}-end`} type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} required />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Minggu libur / ujian</legend>
        <p className="text-sm text-muted-foreground">Tidak ada sesi kuliah yang dibuat di tanggal-tanggal ini.</p>
        {breaks.map((b, i) => (
          <div key={b.key} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 rounded-2xl bg-muted/50 p-2.5">
            <div className="space-y-1">
              <Label htmlFor={`${id}-b${b.key}-start`} className="text-xs">
                Mulai
              </Label>
              <Input
                id={`${id}-b${b.key}-start`}
                type="date"
                value={b.startsOn}
                onChange={(e) => setBreak(b.key, { startsOn: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${id}-b${b.key}-end`} className="text-xs">
                Selesai
              </Label>
              <Input
                id={`${id}-b${b.key}-end`}
                type="date"
                value={b.endsOn}
                onChange={(e) => setBreak(b.key, { endsOn: e.target.value })}
                required
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Hapus libur ${i + 1}`}
              onClick={() => setBreaks((list) => list.filter((x) => x.key !== b.key))}
            >
              <X aria-hidden="true" />
            </Button>
            <div className="col-span-3 space-y-1">
              <Label htmlFor={`${id}-b${b.key}-label`} className="text-xs">
                Keterangan (opsional)
              </Label>
              <Input
                id={`${id}-b${b.key}-label`}
                value={b.label}
                maxLength={40}
                placeholder="UTS"
                onChange={(e) => setBreak(b.key, { label: e.target.value })}
              />
            </div>
          </div>
        ))}
        {breaks.length < 10 && (
          <Button type="button" variant="outline" size="sm" onClick={() => setBreaks((list) => [...list, newBreak()])}>
            <Plus aria-hidden="true" />
            Tambah libur / ujian
          </Button>
        )}
      </fieldset>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Batal
          </Button>
        )}
      </div>
      <FormError message={error} />
    </form>
  );
}

export function AddSemesterForm() {
  return <SemesterForm submitLabel="Simpan semester" onSubmit={createSemester} />;
}

export function SemesterItem({ semester, breaks }: { semester: SemesterRow; breaks: SemesterBreakRow[] }) {
  const [editing, setEditing] = useState(false);
  const { run, pending, error } = useAction();

  if (editing) {
    return (
      <li className="surface p-4">
        <SemesterForm
          initial={{
            name: semester.name,
            startsOn: semester.starts_on,
            endsOn: semester.ends_on,
            breaks: breaks.map((b) => ({ startsOn: b.starts_on, endsOn: b.ends_on, label: b.label ?? '' })),
          }}
          submitLabel="Simpan"
          onSubmit={(input) => updateSemester(semester.id, input)}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="surface space-y-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{semester.name}</span>
        {semester.is_active && (
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary-ink">Aktif</span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{formatDateRange(semester.starts_on, semester.ends_on)}</p>
      {breaks.length > 0 && (
        <ul className="space-y-0.5 text-sm">
          {breaks.map((b) => (
            <li key={b.id} className="text-muted-foreground">
              <span className="font-medium text-foreground">{b.label ?? 'Libur'}</span> · {formatDateRange(b.starts_on, b.ends_on)}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap justify-end gap-1">
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
          <Pencil aria-hidden="true" />
          Edit
        </Button>
        {!semester.is_active && (
          <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setActiveSemester(semester.id))}>
            <CalendarCheck aria-hidden="true" />
            Jadikan aktif
          </Button>
        )}
      </div>
      <FormError message={error} />
    </li>
  );
}
