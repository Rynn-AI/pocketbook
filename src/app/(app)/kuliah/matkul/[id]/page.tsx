import { Camera, NotebookPen } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { DocumentList } from '@/components/kuliah/document-list';
import { ScheduleEditor } from '@/components/kuliah/schedule-editor';
import { StorageMeter } from '@/components/kuliah/storage-meter';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { saveSchedules } from '@/lib/kuliah/actions';
import { getCourse, getStorageUsage, getUserId, type DocumentWithUrls } from '@/lib/kuliah/queries';
import { nextSessionNumber } from '@/lib/kuliah/sessions';
import { storageStatus } from '@/lib/kuliah/storage';
import { formatSessionDate, formatTimeRange, normalizeTime } from '@/lib/kuliah/time';
import type { ClassSessionRow } from '@/lib/kuliah/types';
import { todayJakartaNow } from '@/lib/today';
import { cn } from '@/lib/utils';
import { EditCourseForm } from '../course-form';
import { AddSessionForm } from './add-session-form';

export const metadata: Metadata = { title: 'Mata kuliah · Pocketbook' };

const TABS = [
  { key: 'sesi', label: 'Sesi' },
  { key: 'jadwal', label: 'Jadwal' },
  { key: 'dokumen', label: 'Dokumen' },
  { key: 'info', label: 'Info' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const isTab = (v: unknown): v is TabKey => TABS.some((t) => t.key === v);

export default function CoursePage({ params, searchParams }: PageProps<'/kuliah/matkul/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CourseContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function SessionRow({
  session,
  photos,
  today,
}: {
  session: ClassSessionRow;
  photos: number;
  today: string;
}) {
  const cancelled = session.status === 'cancelled';
  const isToday = session.occurs_on === today;
  return (
    <li>
      <Link
        href={`/kuliah/sesi/${session.id}`}
        className={cn(
          'flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
          isToday && 'bg-primary/10 ring-1 ring-primary/40',
          cancelled && 'opacity-70',
        )}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-sm font-bold tabular-nums">
          {session.number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 text-sm">
            <span className={cn('font-semibold', cancelled && 'line-through')}>{formatSessionDate(session.occurs_on)}</span>
            <span className="text-muted-foreground tabular-nums">{formatTimeRange(session.start_time, session.end_time)}</span>
            {isToday && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">Hari ini</span>}
            {cancelled && (
              <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">Batal</span>
            )}
          </span>
          <span className="block truncate text-sm text-muted-foreground">{session.topic ?? 'Belum ada topik'}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
          {photos > 0 && (
            <span className="inline-flex items-center gap-0.5 text-xs" aria-label={`${photos} foto`}>
              <Camera aria-hidden="true" className="size-4" />
              {photos}
            </span>
          )}
          {session.notes && <NotebookPen aria-label="Ada catatan" className="size-4" />}
        </span>
      </Link>
    </li>
  );
}

async function DocumentsTab({
  courseId,
  documents,
}: {
  courseId: string;
  documents: DocumentWithUrls[];
}) {
  const [userId, usedBytes] = await Promise.all([getUserId(), getStorageUsage()]);
  const storage = storageStatus(usedBytes);
  return (
    <div className="space-y-4">
      {storage.warn && (
        <div className="surface p-4">
          <StorageMeter usedBytes={usedBytes} />
        </div>
      )}
      <DocumentList userId={userId} courseId={courseId} documents={documents} storageFull={storage.full} />
    </div>
  );
}

async function CourseContent({ params, searchParams }: Pick<PageProps<'/kuliah/matkul/[id]'>, 'params' | 'searchParams'>) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const data = await getCourse(id);
  if (!data) notFound();

  const tabParam = first(sp.tab);
  const tab: TabKey = isTab(tabParam) ? tabParam : 'sesi';
  const { course, schedules, sessions, photoCounts } = data;
  const today = await todayJakartaNow();
  const firstSchedule = schedules[0];

  return (
    <section>
      <PageHeader title={course.name} back={{ href: '/kuliah/matkul', label: 'Mata kuliah' }} />
      <div className="surface relative mb-6 overflow-hidden py-3 pr-4 pl-5 text-sm">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: course.color }} />
        <p className="text-muted-foreground">
          {[course.code, course.lecturer].filter(Boolean).join(' · ') || 'Belum ada kode atau dosen'}
        </p>
        <p className="mt-0.5 font-medium">{sessions.length} sesi</p>
      </div>

      <nav aria-label="Bagian mata kuliah" className="mb-6">
        <ul className="flex gap-1 rounded-2xl border border-border bg-card/60 p-1">
          {TABS.map((t) => (
            <li key={t.key} className="flex-1">
              <Link
                href={`/kuliah/matkul/${course.id}?tab=${t.key}`}
                aria-current={tab === t.key ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center justify-center rounded-xl text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  tab === t.key ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === 'sesi' && (
        <div className="space-y-8">
          {sessions.length === 0 ? (
            <p className="surface p-5 text-sm text-muted-foreground">
              Belum ada sesi. Isi <Link href={`/kuliah/matkul/${course.id}?tab=jadwal`} className="font-semibold text-primary-ink hover:underline">jadwal mingguan</Link> supaya sesi dibuat otomatis.
            </p>
          ) : (
            <ul className="surface space-y-0.5 p-1.5">
              {sessions.map((s) => (
                <SessionRow key={s.id} session={s} photos={photoCounts[s.id] ?? 0} today={today} />
              ))}
            </ul>
          )}
          <section aria-labelledby="tambah-sesi">
            <SectionHeading id="tambah-sesi" title="Tambah sesi" />
            <div className="surface p-4">
              <AddSessionForm
                courseId={course.id}
                defaults={{
                  number: nextSessionNumber(sessions),
                  occursOn: today,
                  startTime: firstSchedule ? normalizeTime(firstSchedule.start_time) : '08:00',
                  endTime: firstSchedule ? normalizeTime(firstSchedule.end_time) : '09:40',
                  location: firstSchedule?.location ?? '',
                }}
              />
            </div>
          </section>
        </div>
      )}

      {tab === 'jadwal' && (
        <ScheduleEditor initial={schedules} onSave={saveSchedules.bind(null, course.id)} />
      )}

      {tab === 'dokumen' && <DocumentsTab courseId={course.id} documents={data.documents} />}

      {tab === 'info' && (
        <div className="surface p-4">
          <EditCourseForm course={course} />
        </div>
      )}
    </section>
  );
}
