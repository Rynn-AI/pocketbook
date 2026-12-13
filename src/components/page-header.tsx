import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

/** Judul halaman, dengan tautan kembali (opsional) dan aksi di kanan (opsional). */
export function PageHeader({
  title,
  back,
  action,
}: {
  title: string;
  back?: { href: string; label: string };
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-6 space-y-1">
      {back && (
        <Link
          href={back.href}
          className="-ml-2 inline-flex h-10 items-center gap-0.5 rounded-full pr-3 pl-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em]">{title}</h1>
        {action}
      </div>
    </header>
  );
}

/** Judul bagian di dalam halaman, dengan tautan di kanan (opsional). */
export function SectionHeading({
  id,
  title,
  link,
}: {
  id?: string;
  title: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 id={id} className="text-lg font-bold tracking-[-0.01em]">
        {title}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="inline-flex h-10 items-center rounded-full px-2 text-sm font-semibold text-primary-ink hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}
