import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { KuliahTabs } from '@/components/kuliah/kuliah-tabs';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { getActiveSemester, getCourses, getSchedulesForCourses } from '@/lib/kuliah/queries';
import { WEEKDAYS, formatTimeRange } from '@/lib/kuliah/time';
import type { ScheduleRow } from '@/lib/kuliah/types';
import { AddCourseForm } from './course-form';

export const metadata: Metadata = { title: 'Mata kuliah · Pocketbook' };

const headerLink =
  'inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-primary-ink hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

export default function MatkulPage() {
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
        <MatkulContent />
      </Suspense>
    </section>
  );
}

function scheduleSummary(schedules: ScheduleRow[]): string {
  if (schedules.length === 0) return 'Belum ada jadwal';
  return schedules.map((s) => `${WEEKDAYS[s.weekday - 1]} ${formatTimeRange(s.start_time, s.end_time)}`).join(' · ');
}

async function MatkulContent() {
  const active = await getActiveSemester();
  if (!active) {
    return (
      <Link href="/kuliah/semester" className="surface flex flex-col items-start gap-1 border-dashed p-5 hover:bg-card">
        <span className="font-semibold">Buat semester dulu</span>
        <span className="text-sm text-muted-foreground">Mata kuliah selalu masuk ke semester yang aktif.</span>
      </Link>
    );
  }

  const courses = await getCourses(active.id);
  const schedules = await getSchedulesForCourses(courses.map((c) => c.id));

  return (
    <div className="space-y-8">
      <section aria-labelledby="matkul-list">
        <SectionHeading id="matkul-list" title={active.name} />
        {courses.length === 0 ? (
          <p className="surface p-5 text-sm text-muted-foreground">Belum ada mata kuliah di semester ini.</p>
        ) : (
          <ul className="space-y-2">
            {courses.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/kuliah/matkul/${c.id}`}
                  className="surface relative flex flex-col gap-0.5 overflow-hidden py-3.5 pr-4 pl-5 transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: c.color }} />
                  <span className="flex items-baseline gap-2">
                    <span className="truncate font-semibold">{c.name}</span>
                    {c.code && <span className="shrink-0 text-xs font-medium text-muted-foreground">{c.code}</span>}
                  </span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {scheduleSummary(schedules.filter((s) => s.course_id === c.id))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="matkul-new">
        <SectionHeading id="matkul-new" title="Tambah mata kuliah" />
        <div className="surface p-4">
          <AddCourseForm usedColors={courses.map((c) => c.color)} />
        </div>
      </section>
    </div>
  );
}
