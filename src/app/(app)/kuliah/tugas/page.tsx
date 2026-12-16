import { ClipboardList, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { KuliahTabs } from '@/components/kuliah/kuliah-tabs';
import { TaskItem } from '@/components/kuliah/task-item';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { getTasks, type TaskWithCourse } from '@/lib/kuliah/queries';
import { groupTasks } from '@/lib/kuliah/tasks';
import { todayJakartaNow } from '@/lib/today';

export const metadata: Metadata = { title: 'Tugas & ujian · Pocketbook' };

const DONE_SHOWN = 20;
const headerLink =
  'inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-primary-ink hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

export default function TugasPage() {
  return (
    <section>
      <PageHeader
        title="Kuliah"
        action={
          <Link href="/kuliah/semester" className={headerLink}>
            Semester
          </Link>
        }
      />
      <KuliahTabs />
      <Suspense fallback={<PageSkeleton />}>
        <TugasContent />
      </Suspense>
    </section>
  );
}

function TaskList({ tasks, today }: { tasks: TaskWithCourse[]; today: string }) {
  return (
    <ul className="surface divide-y p-1.5">
      {tasks.map((t) => (
        <li key={t.id}>
          <TaskItem task={t} today={today} />
        </li>
      ))}
    </ul>
  );
}

async function TugasContent() {
  const [tasks, today] = await Promise.all([getTasks(), todayJakartaNow()]);
  const groups = groupTasks(tasks, today);
  const sections = [
    { id: 'terlambat', title: 'Terlambat', tasks: groups.overdue },
    { id: 'dekat', title: '7 hari ke depan', tasks: groups.soon },
    { id: 'nanti', title: 'Nanti', tasks: groups.later },
  ].filter((s) => s.tasks.length > 0);

  return (
    <div className="space-y-8">
      <Link
        href="/kuliah/tugas/baru"
        className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Plus aria-hidden="true" className="size-5" />
        Tambah tugas atau ujian
      </Link>

      {sections.length === 0 && (
        <div className="surface flex flex-col items-start gap-1 p-5">
          <span aria-hidden="true" className="mb-2 grid size-11 place-items-center rounded-2xl bg-primary/15 text-primary-ink">
            <ClipboardList className="size-5" />
          </span>
          <p className="font-semibold">{tasks.length === 0 ? 'Belum ada tugas atau ujian' : 'Semua sudah selesai'}</p>
          <p className="text-sm text-muted-foreground">Yang jatuh dalam 7 hari ke depan juga tampil di Beranda.</p>
        </div>
      )}

      {sections.map((s) => (
        <section key={s.id} aria-labelledby={s.id}>
          <SectionHeading id={s.id} title={s.title} />
          <TaskList tasks={s.tasks} today={today} />
        </section>
      ))}

      {groups.done.length > 0 && (
        <details>
          <summary className="mb-2 cursor-pointer rounded-lg py-2 text-lg font-bold tracking-[-0.01em] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            Selesai ({groups.done.length})
          </summary>
          <TaskList tasks={groups.done.slice(0, DONE_SHOWN)} today={today} />
          {groups.done.length > DONE_SHOWN && (
            <p className="mt-2 text-sm text-muted-foreground">Menampilkan {DONE_SHOWN} yang terbaru.</p>
          )}
        </details>
      )}
    </div>
  );
}
