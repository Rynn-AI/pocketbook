'use client';

import { GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { useOptimistic } from 'react';
import { FormError } from '@/components/form-error';
import { useAction } from '@/components/use-action';
import { setTaskDone } from '@/lib/kuliah/actions';
import type { TaskWithCourse } from '@/lib/kuliah/queries';
import { dueLabel, taskDone } from '@/lib/kuliah/tasks';
import { cn } from '@/lib/utils';

/** Satu baris tugas (bisa dicentang) atau ujian. Mengetuk judulnya membuka halaman ubah. */
export function TaskItem({
  task,
  today,
  showLate = false,
}: {
  task: TaskWithCourse;
  today: string;
  /** Tulis "Terlambat" di baris ini, untuk daftar tanpa judul kelompok (Beranda). */
  showLate?: boolean;
}) {
  const [checked, setChecked] = useOptimistic(task.done_at !== null);
  const { run, error } = useAction();
  const exam = task.kind === 'ujian';
  const done = exam ? taskDone(task, today) : checked;
  const late = !done && task.due_on < today;

  return (
    <div>
      <div className="flex items-start">
        {exam ? (
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center text-muted-foreground">
            <GraduationCap className="size-5" />
          </span>
        ) : (
          <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
            <input
              type="checkbox"
              aria-label={`Selesai: ${task.title}`}
              checked={checked}
              onChange={() =>
                run(async () => {
                  setChecked(!checked);
                  return setTaskDone(task.id, !checked);
                })
              }
              className="size-5 accent-primary-ink"
            />
          </label>
        )}
        <Link
          href={`/kuliah/tugas/${task.id}`}
          className="min-w-0 flex-1 rounded-2xl py-2.5 pr-3 pl-1 transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className={cn('block font-medium break-words', done && 'text-muted-foreground line-through')}>{task.title}</span>
          <span
            className={cn(
              'mt-0.5 block text-sm font-medium tabular-nums',
              late ? 'text-destructive' : done ? 'text-muted-foreground' : 'text-foreground',
            )}
          >
            {late && showLate && 'Terlambat · '}
            {dueLabel(task, today)}
          </span>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: task.course.color }} />
            <span className="truncate">
              {exam && 'Ujian '}
              {task.course.name}
            </span>
            {task.location && <span className="max-w-1/2 shrink-0 truncate">· {task.location}</span>}
          </span>
        </Link>
      </div>
      {error && (
        <div className="px-3 pb-2">
          <FormError message={error} />
        </div>
      )}
    </div>
  );
}
