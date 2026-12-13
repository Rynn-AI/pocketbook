import { MapPin } from 'lucide-react';
import Link from 'next/link';
import { formatSessionDate, formatTimeRange } from '@/lib/kuliah/time';
import type { ClassSessionRow, CourseRow } from '@/lib/kuliah/types';
import { cn } from '@/lib/utils';

type CardSession = Pick<ClassSessionRow, 'id' | 'number' | 'occurs_on' | 'start_time' | 'end_time' | 'location' | 'status' | 'topic'>;

/** Satu pertemuan kuliah: garis warna mata kuliah, jam, ruangan, dan topik. */
export function SessionCard({
  session,
  course,
  showDate = false,
  compact = false,
}: {
  session: CardSession;
  course: Pick<CourseRow, 'name' | 'color'>;
  showDate?: boolean;
  /** Versi sempit untuk kolom kalender minggu: jam, nama, nomor sesi. */
  compact?: boolean;
}) {
  const cancelled = session.status === 'cancelled';
  if (compact) {
    return (
      <Link
        href={`/kuliah/sesi/${session.id}`}
        title={cancelled ? `${course.name} (batal)` : course.name}
        className={cn(
          'relative block overflow-hidden rounded-xl bg-card/80 py-2 pr-2 pl-3 text-xs ring-1 ring-border transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
          cancelled && 'opacity-70',
        )}
      >
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: course.color }} />
        <span className={cn('block font-semibold tabular-nums', cancelled && 'line-through')}>
          {formatTimeRange(session.start_time, session.end_time)}
        </span>
        <span className={cn('block truncate font-medium', cancelled && 'line-through')}>{course.name}</span>
        <span className="block text-muted-foreground">{cancelled ? 'Batal' : `Sesi ${session.number}`}</span>
      </Link>
    );
  }
  return (
    <Link
      href={`/kuliah/sesi/${session.id}`}
      className={cn(
        'surface relative flex gap-3 overflow-hidden py-3.5 pr-4 pl-5 transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        cancelled && 'opacity-70',
      )}
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: course.color }} />
      <span className="w-[5.5rem] shrink-0 text-sm font-semibold tabular-nums">
        {showDate && <span className="block text-xs font-medium text-muted-foreground">{formatSessionDate(session.occurs_on)}</span>}
        <span className={cn(cancelled && 'line-through')}>{formatTimeRange(session.start_time, session.end_time)}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn('truncate font-semibold', cancelled && 'line-through')}>{course.name}</span>
          {cancelled && (
            <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">Batal</span>
          )}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <span>Sesi {session.number}</span>
          {session.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-3.5" />
              {session.location}
            </span>
          )}
        </span>
        {session.topic && <span className="mt-1 block truncate text-sm">{session.topic}</span>}
      </span>
    </Link>
  );
}
