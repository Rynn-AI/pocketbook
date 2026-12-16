import { ClipboardList, GraduationCap } from 'lucide-react';
import Link from 'next/link';
import type { TaskWithCourse } from '@/lib/kuliah/queries';
import { taskDone } from '@/lib/kuliah/tasks';
import { formatTime } from '@/lib/kuliah/time';
import { cn } from '@/lib/utils';

/** Tugas atau ujian di kalender minggu. Garis tepi putus-putus membedakannya dari sesi kuliah. */
export function TaskChip({ task, today }: { task: TaskWithCourse; today: string }) {
  const done = taskDone(task, today);
  const exam = task.kind === 'ujian';
  const Icon = exam ? GraduationCap : ClipboardList;
  const detail = done ? 'selesai' : task.due_time && formatTime(task.due_time);
  return (
    <Link
      href={`/kuliah/tugas/${task.id}`}
      title={task.title}
      className={cn(
        'flex gap-3 rounded-2xl border border-dashed bg-card/60 px-4 py-3 text-sm transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:rounded-xl lg:p-2 lg:text-xs',
        done && 'opacity-70',
      )}
      style={{ borderColor: task.course.color }}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground lg:hidden" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-muted-foreground tabular-nums">
          {exam ? 'Ujian' : 'Tugas'}
          {/* Kolom kalender laptop sempit: jam pindah ke baris sendiri, tanpa titik yang menggantung. */}
          {detail && (
            <>
              <span className="lg:hidden"> · </span>
              <span className="lg:block">{detail}</span>
            </>
          )}
        </span>
        <span className={cn('block truncate text-base font-semibold lg:line-clamp-2 lg:text-xs lg:whitespace-normal', done && 'line-through')}>{task.title}</span>
        <span className="block truncate text-muted-foreground">
          {task.course.name}
          {task.location && ` · ${task.location}`}
        </span>
      </span>
    </Link>
  );
}
