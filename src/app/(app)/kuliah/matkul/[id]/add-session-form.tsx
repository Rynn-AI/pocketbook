'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import { createManualSession } from '@/lib/kuliah/actions';

/** Sesi tambahan di luar jadwal mingguan (misalnya kelas pengganti). */
export function AddSessionForm({
  courseId,
  defaults,
}: {
  courseId: string;
  defaults: { number: number; occursOn: string; startTime: string; endTime: string; location: string };
}) {
  const id = useId();
  const router = useRouter();
  const [v, setV] = useState({ ...defaults, number: String(defaults.number) });
  const { run, pending, error } = useAction();
  const set = (patch: Partial<typeof v>) => setV((x) => ({ ...x, ...patch }));

  return (
    <form
      className="grid grid-cols-2 gap-3 sm:grid-cols-[5rem_1fr_1fr_1fr]"
      onSubmit={(e) => {
        e.preventDefault();
        const number = Number(v.number);
        run(
          async () => {
            const result = await createManualSession(courseId, {
              number,
              occursOn: v.occursOn,
              startTime: v.startTime,
              endTime: v.endTime,
              location: v.location,
            });
            if (result.ok) router.push(`/kuliah/sesi/${result.id}`);
            return result;
          },
          // Nomor berikutnya, supaya kembali ke halaman ini tidak membuat sesi dengan nomor yang sama.
          () => set({ number: String(number + 1) }),
        );
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-num`}>Nomor</Label>
        <Input
          id={`${id}-num`}
          type="number"
          inputMode="numeric"
          min={1}
          max={99}
          value={v.number}
          onChange={(e) => set({ number: e.target.value })}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-date`}>Tanggal</Label>
        <Input id={`${id}-date`} type="date" value={v.occursOn} onChange={(e) => set({ occursOn: e.target.value })} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-start`}>Mulai</Label>
        <Input id={`${id}-start`} type="time" value={v.startTime} onChange={(e) => set({ startTime: e.target.value })} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-end`}>Selesai</Label>
        <Input id={`${id}-end`} type="time" value={v.endTime} onChange={(e) => set({ endTime: e.target.value })} required />
      </div>
      <div className="col-span-2 space-y-1.5 sm:col-span-3">
        <Label htmlFor={`${id}-loc`}>Ruangan</Label>
        <Input id={`${id}-loc`} value={v.location} maxLength={60} onChange={(e) => set({ location: e.target.value })} />
      </div>
      <div className="col-span-2 flex items-end sm:col-span-1">
        <Button type="submit" disabled={pending} className="w-full">
          Tambah sesi
        </Button>
      </div>
      <div className="col-span-2 sm:col-span-4">
        <FormError message={error} />
      </div>
    </form>
  );
}
