import { TaskItem } from '@/components/kuliah/task-item';
import { SectionHeading } from '@/components/page-header';
import type { TaskWithCourse } from '@/lib/kuliah/queries';
import { homeTasks } from '@/lib/kuliah/tasks';

/** Tugas & ujian terdekat di Beranda (maksimal 3). Tidak tampil bila tidak ada. */
export function TaskSummary({ tasks, today }: { tasks: TaskWithCourse[]; today: string }) {
  const shown = homeTasks(tasks, today);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="tugas-heading">
      <SectionHeading id="tugas-heading" title="Tugas & ujian" link={{ href: '/kuliah/tugas', label: 'Lihat semua' }} />
      <ul className="surface divide-y p-1.5">
        {shown.map((t) => (
          <li key={t.id}>
            <TaskItem task={t} today={today} showLate />
          </li>
        ))}
      </ul>
    </section>
  );
}
