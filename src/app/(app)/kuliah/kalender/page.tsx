import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { KuliahTabs } from '@/components/kuliah/kuliah-tabs';
import { SessionCard } from '@/components/kuliah/session-card';
import { TaskChip } from '@/components/kuliah/task-chip';
import { PageHeader } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { addDays, isDateKey, monthGrid, monthKey, shiftMonth, startOfWeek } from '@/lib/dates';
import { getSessionsInRange, getTasksInRange, type SessionWithCourse, type TaskWithCourse } from '@/lib/kuliah/queries';
import { calendarDots } from '@/lib/kuliah/sessions';
import { taskDates } from '@/lib/kuliah/tasks';
import { WEEKDAYS, formatSessionDate, formatShortDate } from '@/lib/kuliah/time';
import { todayJakartaNow } from '@/lib/today';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Kalender kuliah · Pocketbook' };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const href = (view: 'minggu' | 'bulan', date?: string) =>
  `/kuliah/kalender?tampilan=${view}${date ? `&tanggal=${date}` : ''}`;

const headerLink =
  'inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-primary-ink hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';
const navButton =
  'inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-border bg-card/60 px-3 text-sm font-medium transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function KalenderPage({ searchParams }: PageProps<'/kuliah/kalender'>) {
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
        <KalenderContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

function Toolbar({
  view,
  date,
  title,
  prev,
  next,
  resetLabel,
}: {
  view: 'minggu' | 'bulan';
  date: string;
  title: string;
  prev: string;
  next: string;
  resetLabel: string;
}) {
  return (
    <div className="mb-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-xl border border-border bg-card/60 p-0.5" role="group" aria-label="Tampilan kalender">
          {(['minggu', 'bulan'] as const).map((v) => (
            <Link
              key={v}
              href={href(v, date)}
              aria-current={view === v ? 'page' : undefined}
              className={cn(
                'flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {v === 'minggu' ? 'Minggu' : 'Bulan'}
            </Link>
          ))}
        </div>
        <Link href={href(view)} className={navButton}>
          {resetLabel}
        </Link>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Link href={prev} className={navButton} aria-label={view === 'minggu' ? 'Minggu sebelumnya' : 'Bulan sebelumnya'}>
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Link>
        <h2 className="text-center text-lg font-bold capitalize">{title}</h2>
        <Link href={next} className={navButton} aria-label={view === 'minggu' ? 'Minggu berikutnya' : 'Bulan berikutnya'}>
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  );
}

function WeekView({
  start,
  today,
  sessions,
  tasks,
}: {
  start: string;
  today: string;
  sessions: SessionWithCourse[];
  tasks: TaskWithCourse[];
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <ol className="space-y-4 lg:grid lg:grid-cols-7 lg:gap-2 lg:space-y-0">
      {days.map((d) => {
        const list = sessions.filter((s) => s.occurs_on === d);
        const due = tasks.filter((t) => t.due_on === d);
        const isToday = d === today;
        return (
          <li
            key={d}
            aria-current={isToday ? 'date' : undefined}
            className={cn('rounded-2xl p-2 lg:min-h-40', isToday && 'bg-primary/10 ring-1 ring-primary/40')}
          >
            <h3 className={cn('mb-2 text-sm font-semibold', isToday ? 'text-primary-ink' : 'text-muted-foreground')}>
              {formatSessionDate(d)}
              {isToday && <span className="ml-1.5 lg:hidden">· Hari ini</span>}
            </h3>
            {list.length + due.length === 0 ? (
              <p className="text-sm text-muted-foreground" aria-label="Tidak ada kuliah, tugas, atau ujian">
                —
              </p>
            ) : (
              <ul className="space-y-2">
                {list.map((s) => (
                  <li key={s.id}>
                    <div className="lg:hidden">
                      <SessionCard session={s} course={s.course} />
                    </div>
                    <div className="hidden lg:block">
                      <SessionCard session={s} course={s.course} compact />
                    </div>
                  </li>
                ))}
                {due.map((t) => (
                  <li key={t.id}>
                    <TaskChip task={t} today={today} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function MonthView({
  month,
  grid,
  today,
  sessions,
  tasks,
}: {
  month: string;
  grid: string[][];
  today: string;
  sessions: SessionWithCourse[];
  tasks: TaskWithCourse[];
}) {
  const dots = calendarDots(sessions);
  const dueDates = taskDates(tasks);
  return (
    <div className="surface p-2">
      <div className="grid grid-cols-7 pb-1 text-center text-xs font-semibold text-muted-foreground" aria-hidden="true">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w.slice(0, 3)}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {grid.flat().map((d) => {
          const inMonth = monthKey(d) === month;
          const isToday = d === today;
          const dot = dots.get(d);
          const count = dot ? dot.colors.length + dot.extra : 0;
          const due = dueDates.get(d) ?? 0;
          const label = [count > 0 && `${count} kuliah`, due > 0 && `${due} tugas atau ujian`].filter(Boolean).join(', ');
          return (
            <li key={d}>
              <Link
                href={href('minggu', d)}
                aria-label={`${formatSessionDate(d)}: ${label || 'kosong'}`}
                aria-current={isToday ? 'date' : undefined}
                className={cn(
                  'flex aspect-square flex-col items-center justify-start gap-1 rounded-xl pt-1.5 text-sm tabular-nums transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:aspect-auto sm:h-16',
                  !inMonth && 'text-muted-foreground/50',
                  isToday && 'bg-primary font-bold text-primary-foreground hover:bg-primary/90',
                )}
              >
                {Number(d.slice(8))}
                {(dot || due > 0) && (
                  <span aria-hidden="true" className="flex items-center gap-0.5">
                    {dot?.colors.map((c, i) => (
                      <span key={i} className="size-1.5 rounded-full ring-1 ring-card" style={{ backgroundColor: c }} />
                    ))}
                    {dot && dot.extra > 0 && <span className="text-[0.6rem] leading-none font-semibold">+{dot.extra}</span>}
                    {/* Wajik = ada tugas atau ujian; warnanya ikut teks supaya beda dari titik kuliah. */}
                    {due > 0 && <span className="ml-0.5 size-1.5 rotate-45 bg-current" />}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="flex flex-wrap gap-x-4 gap-y-1 px-2 pt-3 pb-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          Kuliah
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rotate-45 bg-foreground" />
          Tugas atau ujian
        </span>
      </p>
    </div>
  );
}

async function KalenderContent({ searchParams }: Pick<PageProps<'/kuliah/kalender'>, 'searchParams'>) {
  const [sp, today] = await Promise.all([searchParams, todayJakartaNow()]);
  const tanggal = first(sp.tanggal);
  const date = isDateKey(tanggal) ? tanggal : today;
  const view = first(sp.tampilan) === 'bulan' ? 'bulan' : 'minggu';

  if (view === 'minggu') {
    const start = startOfWeek(date);
    const end = addDays(start, 6);
    const [sessions, tasks] = await Promise.all([getSessionsInRange(start, end), getTasksInRange(start, end)]);
    return (
      <>
        <Toolbar
          view="minggu"
          date={date}
          title={`${formatShortDate(start)} – ${formatShortDate(end)}`}
          prev={href('minggu', addDays(start, -7))}
          next={href('minggu', addDays(start, 7))}
          resetLabel="Minggu ini"
        />
        <WeekView start={start} today={today} sessions={sessions} tasks={tasks} />
      </>
    );
  }

  const month = monthKey(date);
  const grid = monthGrid(month);
  const range = [grid[0][0], grid[grid.length - 1][6]] as const;
  const [sessions, tasks] = await Promise.all([getSessionsInRange(...range), getTasksInRange(...range)]);
  return (
    <>
      <Toolbar
        view="bulan"
        date={date}
        title={monthLabel.format(new Date(`${month}-01T00:00:00Z`))}
        prev={href('bulan', `${shiftMonth(month, -1)}-01`)}
        next={href('bulan', `${shiftMonth(month, 1)}-01`)}
        resetLabel="Bulan ini"
      />
      <MonthView month={month} grid={grid} today={today} sessions={sessions} tasks={tasks} />
    </>
  );
}
