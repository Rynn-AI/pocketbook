'use client';

import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import type { ActionResult } from '@/lib/action-result';
import { createCourse, updateCourse } from '@/lib/kuliah/actions';
import { COURSE_COLORS } from '@/lib/kuliah/schemas';
import type { CourseRow } from '@/lib/kuliah/types';
import { cn } from '@/lib/utils';

const COLOR_NAMES: Record<(typeof COURSE_COLORS)[number], string> = {
  '#5b7a34': 'Hijau zaitun',
  '#b0563a': 'Merah bata',
  '#48697d': 'Biru batu',
  '#a0703f': 'Cokelat',
  '#7a4e6b': 'Ungu plum',
  '#2f7f78': 'Hijau toska',
  '#b8902f': 'Kuning mustard',
  '#6b6f80': 'Abu-abu',
};

type CourseValues = { name: string; code: string; lecturer: string; color: string };

export function CourseForm({
  initial,
  submitLabel,
  onSubmit,
  onDone,
  resetOnDone = false,
}: {
  initial: CourseValues;
  submitLabel: string;
  onSubmit: (input: CourseValues) => Promise<ActionResult>;
  onDone?: () => void;
  /** Kosongkan form setelah berhasil (form tambah), supaya kembali ke halaman ini tidak membuat duplikat. */
  resetOnDone?: boolean;
}) {
  const id = useId();
  const [values, setValues] = useState(initial);
  const { run, pending, error } = useAction();
  const set = (patch: Partial<CourseValues>) => setValues((v) => ({ ...v, ...patch }));

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => onSubmit(values),
          () => {
            if (resetOnDone) setValues(initial);
            onDone?.();
          },
        );
      }}
    >
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${id}-name`}>Nama</Label>
        <Input
          id={`${id}-name`}
          value={values.name}
          maxLength={60}
          placeholder="Algoritma dan Pemrograman"
          onChange={(e) => set({ name: e.target.value })}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-code`}>Kode (opsional)</Label>
        <Input id={`${id}-code`} value={values.code} maxLength={20} onChange={(e) => set({ code: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-lecturer`}>Dosen (opsional)</Label>
        <Input id={`${id}-lecturer`} value={values.lecturer} maxLength={60} onChange={(e) => set({ lecturer: e.target.value })} />
      </div>
      <fieldset className="space-y-1.5 sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">Warna</legend>
        <div className="flex flex-wrap gap-2">
          {COURSE_COLORS.map((hex) => {
            const picked = values.color === hex;
            return (
              <button
                key={hex}
                type="button"
                aria-label={COLOR_NAMES[hex]}
                aria-pressed={picked}
                onClick={() => set({ color: hex })}
                className={cn(
                  'grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-card transition-transform outline-none active:scale-90 focus-visible:ring-3 focus-visible:ring-ring',
                  picked && 'ring-2 ring-foreground',
                )}
                style={{ backgroundColor: hex }}
              >
                {picked && <Check className="size-4 text-white" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </div>
      <div className="sm:col-span-2">
        <FormError message={error} />
      </div>
    </form>
  );
}

/** Tambah mata kuliah ke semester aktif, lalu buka halamannya untuk mengisi jadwal. */
export function AddCourseForm({ usedColors }: { usedColors: string[] }) {
  const router = useRouter();
  const color = COURSE_COLORS.find((c) => !usedColors.includes(c)) ?? COURSE_COLORS[0];
  return (
    <CourseForm
      initial={{ name: '', code: '', lecturer: '', color }}
      submitLabel="Tambah mata kuliah"
      resetOnDone
      onSubmit={async (input) => {
        const result = await createCourse(input);
        if (result.ok) router.push(`/kuliah/matkul/${result.id}?tab=jadwal`);
        return result;
      }}
    />
  );
}

export function EditCourseForm({ course }: { course: CourseRow }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-2">
      <CourseForm
        initial={{ name: course.name, code: course.code ?? '', lecturer: course.lecturer ?? '', color: course.color }}
        submitLabel="Simpan"
        onSubmit={(input) => {
          setSaved(false);
          return updateCourse(course.id, input);
        }}
        onDone={() => setSaved(true)}
      />
      {saved && (
        <p role="status" className="text-sm font-medium text-primary-ink">
          Tersimpan.
        </p>
      )}
    </div>
  );
}
