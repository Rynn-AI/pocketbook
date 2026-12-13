import { CalendarPlus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { KuliahTabs } from '@/components/kuliah/kuliah-tabs';
import { SessionCard } from '@/components/kuliah/session-card';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { addDays } from '@/lib/dates';
import { getActiveSemester, getSessionsInRange, type SessionWithCourse } from '@/lib/kuliah/queries';
import { todayAndTomorrow } from '@/lib/kuliah/sessions';
import { formatSessionDate } from '@/lib/kuliah/time';
import { todayJakartaNow } from '@/lib/today';

export const metadata: Metadata = { title: 'Kuliah · Pocketbook' };

const headerLink =
  'inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-primary-ink hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

export default function KuliahPage() {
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
        <TodayContent />
      </Suspense>
    </section>
  );
}

function DayList({ id, title, date, sessions }: { id: string; title: string; date: string; sessions: SessionWithCourse[] }) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} title={`${title} · ${formatSessionDate(date)}`} />
      {sessions.length === 0 ? (
        <p className="surface p-5 text-sm text-muted-foreground">Tidak ada kuliah.</p>
      ) : (
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id}>
              <SessionCard session={s} course={s.course} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function TodayContent() {
  const [active, today] = await Promise.all([getActiveSemester(), todayJakartaNow()]);

  if (!active) {
    return (
      <Link
        href="/kuliah/semester"
        className="surface flex flex-col items-start gap-1 border-dashed p-5 transition-colors hover:bg-card"
      >
        <span aria-hidden="true" className="mb-2 grid size-11 place-items-center rounded-2xl bg-primary/15 text-primary-ink">
          <CalendarPlus className="size-5" />
        </span>
        <span className="font-semibold">Buat semester dulu</span>
        <span className="text-sm text-muted-foreground">
          Isi tanggal semester dan minggu libur, lalu tambahkan mata kuliah beserta jadwalnya.
        </span>
      </Link>
    );
  }

  const tomorrow = addDays(today, 1);
  const days = todayAndTomorrow(await getSessionsInRange(today, tomorrow), today);

  return (
    <div className="space-y-8">
      <DayList id="hari-ini" title="Hari ini" date={today} sessions={days.today} />
      <DayList id="besok" title="Besok" date={tomorrow} sessions={days.tomorrow} />
    </div>
  );
}
