import { BookOpen } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';

export const metadata: Metadata = { title: 'Kuliah · Pocketbook' };

export default function KuliahPage() {
  return (
    <section>
      <PageHeader title="Kuliah" />
      <div className="surface flex flex-col items-start gap-3 p-6">
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-2xl bg-transfer/12 text-transfer">
          <BookOpen className="size-6" />
        </span>
        <p className="font-semibold">Segera hadir</p>
        <p className="text-sm text-muted-foreground">Jadwal dan catatan kuliah akan ada di sini.</p>
      </div>
    </section>
  );
}
