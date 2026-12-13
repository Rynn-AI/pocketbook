import { LogOut } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/login/actions';

export const metadata: Metadata = { title: 'Pengaturan · Pocketbook' };

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function PengaturanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PengaturanContent />
    </Suspense>
  );
}

async function PengaturanContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email ?? '-';

  return (
    <section>
      <PageHeader title="Pengaturan" />
      <section aria-labelledby="akun">
        <SectionHeading id="akun" title="Akun" />
        <div className="surface flex flex-wrap items-center gap-4 p-4">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/15 text-lg font-bold text-primary-ink uppercase"
          >
            {email.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">Masuk sebagai</p>
            <p className="truncate font-semibold">{email}</p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              <LogOut aria-hidden="true" />
              Keluar
            </Button>
          </form>
        </div>
      </section>
    </section>
  );
}
