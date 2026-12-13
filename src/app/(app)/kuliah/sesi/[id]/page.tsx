import { ChevronRight, MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PhotoGallery } from '@/components/kuliah/photo-gallery';
import { PhotoUploader } from '@/components/kuliah/photo-uploader';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { getSessionDetail, getStorageUsage, getUserId } from '@/lib/kuliah/queries';
import { storageStatus } from '@/lib/kuliah/storage';
import { formatSessionDate, formatShortDate, formatTimeRange } from '@/lib/kuliah/time';
import { SessionContent, SessionScheduleForm } from './session-form';

export const metadata: Metadata = { title: 'Sesi kuliah · Pocketbook' };

export default function SesiPage({ params }: PageProps<'/kuliah/sesi/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SesiContent params={params} />
    </Suspense>
  );
}

async function SesiContent({ params }: Pick<PageProps<'/kuliah/sesi/[id]'>, 'params'>) {
  const { id } = await params;
  const [detail, userId, usedBytes] = await Promise.all([getSessionDetail(id), getUserId(), getStorageUsage()]);
  if (!detail) notFound();
  const { session, course, previous, photos } = detail;
  const cancelled = session.status === 'cancelled';

  return (
    <section className="mx-auto max-w-2xl">
      <PageHeader title={`Sesi ${session.number}`} back={{ href: `/kuliah/matkul/${course.id}`, label: course.name }} />

      <div className="surface relative mb-6 space-y-1 overflow-hidden py-3.5 pr-4 pl-5">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: course.color }} />
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <span className={cancelled ? 'line-through' : undefined}>{course.name}</span>
          {cancelled && (
            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">Batal</span>
          )}
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatSessionDate(session.occurs_on)} {session.occurs_on.slice(0, 4)} ·{' '}
          {formatTimeRange(session.start_time, session.end_time)}
        </p>
        {session.location && (
          <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5" />
            {session.location}
          </p>
        )}
      </div>

      <div className="space-y-8">
        <SessionContent
          // Pasang ulang hanya kalau pindah ke sesi lain.
          key={session.id}
          sessionId={session.id}
          initialTopic={session.topic ?? ''}
          initialNotes={session.notes ?? ''}
        />

        <section aria-labelledby="foto-papan" className="space-y-3">
          <SectionHeading id="foto-papan" title="Foto papan tulis" />
          <PhotoGallery photos={photos} />
          <PhotoUploader userId={userId} sessionId={session.id} storageFull={storageStatus(usedBytes).full} />
        </section>

        {previous && (
          <section aria-labelledby="sesi-sebelumnya">
            <SectionHeading id="sesi-sebelumnya" title="Sesi sebelumnya" />
            <Link
              href={`/kuliah/sesi/${previous.id}`}
              className="surface flex items-center gap-3 p-3.5 transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  Sesi {previous.number} · {formatShortDate(previous.occurs_on)}
                </span>
                <span className="block truncate text-sm text-muted-foreground">{previous.topic ?? 'Belum ada topik'}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 text-muted-foreground" />
            </Link>
          </section>
        )}

        <section aria-labelledby="atur-sesi">
          <SectionHeading id="atur-sesi" title="Atur sesi" />
          <SessionScheduleForm
            // Form memakai nilai terbaru dari server setelah sesi digeser atau dibatalkan.
            key={[session.status, session.number, session.occurs_on, session.start_time, session.end_time, session.location].join('|')}
            session={session}
          />
        </section>
      </div>
    </section>
  );
}
