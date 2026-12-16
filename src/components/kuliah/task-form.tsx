'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import type { ActionResult } from '@/lib/action-result';
import type { CourseRow, TaskKind } from '@/lib/kuliah/types';
import { cn } from '@/lib/utils';

export interface TaskFormValue {
  kind: TaskKind;
  courseId: string;
  title: string;
  dueOn: string;
  dueTime: string;
  location: string;
  notes: string;
}

const EMPTY: TaskFormValue = { kind: 'tugas', courseId: '', title: '', dueOn: '', dueTime: '', location: '', notes: '' };
const KINDS: { kind: TaskKind; label: string }[] = [
  { kind: 'tugas', label: 'Tugas' },
  { kind: 'ujian', label: 'Ujian' },
];

/** Tambah atau ubah satu tugas/ujian, lalu kembali ke daftarnya. */
export function TaskForm({
  courses,
  initial,
  action,
  submitLabel = 'Simpan',
}: {
  courses: Pick<CourseRow, 'id' | 'name'>[];
  /** Mode ubah. */
  initial?: TaskFormValue;
  action: (input: TaskFormValue) => Promise<ActionResult>;
  submitLabel?: string;
}) {
  const id = useId();
  const router = useRouter();
  const [v, setV] = useState(initial ?? EMPTY);
  const { run, pending, error } = useAction();
  const set = (patch: Partial<TaskFormValue>) => setV((x) => ({ ...x, ...patch }));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => action(v),
          () => {
            // Halaman tambah disimpan (Activity): kosongkan supaya tidak tersimpan dua kali saat dibuka lagi.
            if (!initial) setV(EMPTY);
            router.push('/kuliah/tugas');
          },
        );
      }}
    >
      <div className="grid grid-cols-2 gap-1 rounded-2xl border bg-card/60 p-1" role="group" aria-label="Jenis">
        {KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            aria-pressed={v.kind === k.kind}
            onClick={() => set({ kind: k.kind })}
            className={cn(
              'h-11 rounded-xl text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              v.kind === k.kind ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-course`}>Mata kuliah</Label>
        <NativeSelect id={`${id}-course`} value={v.courseId} required onChange={(e) => set({ courseId: e.target.value })}>
          <option value="" disabled>
            Pilih mata kuliah
          </option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-title`}>Judul</Label>
        <Input
          id={`${id}-title`}
          value={v.title}
          maxLength={80}
          required
          autoComplete="off"
          placeholder={v.kind === 'ujian' ? 'Misalnya UTS' : 'Misalnya Laporan praktikum 3'}
          onChange={(e) => set({ title: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${id}-date`}>Tanggal</Label>
          <Input id={`${id}-date`} type="date" value={v.dueOn} required onChange={(e) => set({ dueOn: e.target.value })} />
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${id}-time`}>Jam (opsional)</Label>
          <Input id={`${id}-time`} type="time" value={v.dueTime} onChange={(e) => set({ dueTime: e.target.value })} />
        </div>
      </div>

      {v.kind === 'ujian' && (
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-loc`}>Ruangan (opsional)</Label>
          <Input id={`${id}-loc`} value={v.location} maxLength={60} onChange={(e) => set({ location: e.target.value })} />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-notes`}>Catatan (opsional)</Label>
        <textarea
          id={`${id}-notes`}
          value={v.notes}
          maxLength={500}
          rows={3}
          onChange={(e) => set({ notes: e.target.value })}
          className="min-h-24 w-full rounded-xl border border-input bg-card px-3.5 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        />
      </div>

      <FormError message={error} />
      <Button type="submit" size="lg" className="h-12 w-full text-base font-bold" disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
