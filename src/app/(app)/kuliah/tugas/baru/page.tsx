import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { TaskForm } from '@/components/kuliah/task-form';
import { PageHeader } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { createTask } from '@/lib/kuliah/actions';
import { getActiveSemester, getCourses } from '@/lib/kuliah/queries';

export const metadata: Metadata = { title: 'Tambah tugas atau ujian · Pocketbook' };

export default function TugasBaruPage() {
  return (
    <section className="mx-auto max-w-lg">
      <PageHeader title="Tambah" back={{ href: '/kuliah/tugas', label: 'Tugas' }} />
      <Suspense fallback={<PageSkeleton />}>
        <TugasBaruContent />
      </Suspense>
    </section>
  );
}

async function TugasBaruContent() {
  const semester = await getActiveSemester();
  const courses = semester ? await getCourses(semester.id) : [];
  if (courses.length === 0) {
    return (
      <Link
        href={semester ? '/kuliah/matkul' : '/kuliah/semester'}
        className="surface flex flex-col items-start gap-1 border-dashed p-5 transition-colors hover:bg-card"
      >
        <span className="font-semibold">{semester ? 'Tambah mata kuliah dulu' : 'Buat semester dulu'}</span>
        <span className="text-sm text-muted-foreground">Setiap tugas dan ujian terhubung ke satu mata kuliah.</span>
      </Link>
    );
  }
  return <TaskForm courses={courses} action={createTask} />;
}
