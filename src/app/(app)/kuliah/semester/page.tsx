import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { getSemesters } from '@/lib/kuliah/queries';
import { AddSemesterForm, SemesterItem } from './semester-form';

export const metadata: Metadata = { title: 'Semester · Pocketbook' };

export default function SemesterPage() {
  return (
    <section>
      <PageHeader title="Semester" back={{ href: '/kuliah', label: 'Kuliah' }} />
      <Suspense fallback={<PageSkeleton />}>
        <SemesterContent />
      </Suspense>
    </section>
  );
}

async function SemesterContent() {
  const semesters = await getSemesters();

  return (
    <div className="space-y-8">
      {semesters.length > 0 && (
        <section aria-labelledby="semester-list">
          <SectionHeading id="semester-list" title="Daftar semester" />
          <ul className="space-y-3">
            {semesters.map((s) => (
              <SemesterItem key={s.id} semester={s} breaks={s.breaks} />
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="semester-new">
        <SectionHeading id="semester-new" title={semesters.length === 0 ? 'Buat semester pertama' : 'Tambah semester'} />
        <div className="surface p-4">
          <AddSemesterForm />
        </div>
      </section>
    </div>
  );
}
