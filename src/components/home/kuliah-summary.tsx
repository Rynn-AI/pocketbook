import { CalendarPlus } from 'lucide-react';
import Link from 'next/link';
import { SessionCard } from '@/components/kuliah/session-card';
import { SectionHeading } from '@/components/page-header';
import type { SessionWithCourse } from '@/lib/kuliah/queries';

const TITLES = { today: 'Kuliah hari ini', tomorrow: 'Kuliah besok' } as const;

/** Ringkasan Kuliah di Beranda: sesi hari ini, atau besok kalau hari ini kosong. */
export function KuliahSummary({
  hasSemester,
  day,
}: {
  hasSemester: boolean;
  day: { which: 'today' | 'tomorrow'; sessions: SessionWithCourse[] } | null;
}) {
  return (
    <section aria-labelledby="kuliah-heading">
      <SectionHeading
        id="kuliah-heading"
        title={day ? TITLES[day.which] : 'Kuliah'}
        link={{ href: '/kuliah', label: 'Lihat semua' }}
      />
      {!hasSemester ? (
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
      ) : !day ? (
        <p className="surface p-5 text-sm text-muted-foreground">Tidak ada kuliah hari ini dan besok.</p>
      ) : (
        <ul className="space-y-2">
          {day.sessions.map((s) => (
            <li key={s.id}>
              <SessionCard session={s} course={s.course} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
