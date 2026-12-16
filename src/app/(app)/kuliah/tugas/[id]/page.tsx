import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { TaskForm, type TaskFormValue } from '@/components/kuliah/task-form';
import { PageHeader } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { updateTask } from '@/lib/kuliah/actions';
import { getActiveSemester, getCourses, getTask } from '@/lib/kuliah/queries';
import { normalizeTime } from '@/lib/kuliah/time';
import { DeleteTask } from './delete-task';

export const metadata: Metadata = { title: 'Ubah tugas atau ujian · Pocketbook' };

export default function UbahTugasPage({ params }: PageProps<'/kuliah/tugas/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UbahTugasContent params={params} />
    </Suspense>
  );
}

async function UbahTugasContent({ params }: Pick<PageProps<'/kuliah/tugas/[id]'>, 'params'>) {
  const { id } = await params;
  const [task, semester] = await Promise.all([getTask(id), getActiveSemester()]);
  if (!task) notFound();

  const active = semester ? await getCourses(semester.id) : [];
  // Mata kuliah dari semester lama tetap harus bisa dipilih saat tugasnya diubah.
  const courses = active.some((c) => c.id === task.course_id) ? active : [task.course, ...active];
  const initial: TaskFormValue = {
    kind: task.kind,
    courseId: task.course_id,
    title: task.title,
    dueOn: task.due_on,
    dueTime: task.due_time ? normalizeTime(task.due_time) : '',
    location: task.location ?? '',
    notes: task.notes ?? '',
  };

  return (
    <section className="mx-auto max-w-lg">
      <PageHeader title={task.kind === 'ujian' ? 'Ubah ujian' : 'Ubah tugas'} back={{ href: '/kuliah/tugas', label: 'Tugas' }} />
      <div className="space-y-3">
        <TaskForm
          // Halaman bisa disimpan (Activity): pasang ulang form kalau datanya berubah di tempat lain.
          key={JSON.stringify(initial)}
          courses={courses}
          initial={initial}
          action={updateTask.bind(null, task.id)}
          submitLabel="Simpan perubahan"
        />
        <DeleteTask id={task.id} kind={task.kind} />
      </div>
    </section>
  );
}
