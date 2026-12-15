import { LogOut } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StorageMeter } from '@/components/kuliah/storage-meter';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { Button } from '@/components/ui/button';
import { getStorageUsage } from '@/lib/kuliah/queries';
import { getCategories } from '@/lib/money/queries';
import { getAccount } from '@/lib/profile/queries';
import { signOut } from '@/app/login/actions';
import { NicknameForm } from './nickname-form';
import { SnackLimitForm } from './snack-limit-form';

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
  const [account, usedBytes, categories] = await Promise.all([getAccount(), getStorageUsage(), getCategories()]);
  const email = account.email ?? '-';

  return (
    <section>
      <PageHeader title="Pengaturan" />
      <section aria-labelledby="akun">
        <SectionHeading id="akun" title="Akun" />
        <div className="surface divide-y">
          <div className="flex flex-wrap items-center gap-4 p-4">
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
          <div className="p-4">
            <NicknameForm nickname={account.nickname} />
          </div>
        </div>
      </section>
      <section aria-labelledby="batas-jajan" className="mt-8">
        <SectionHeading id="batas-jajan" title="Batas jajan" />
        <div className="surface p-4">
          <SnackLimitForm limit={account.snackLimit} categories={categories.filter((c) => c.kind === 'expense')} />
        </div>
      </section>
      <section aria-labelledby="penyimpanan" className="mt-8">
        <SectionHeading id="penyimpanan" title="Penyimpanan" />
        <div className="surface space-y-2 p-4">
          <StorageMeter usedBytes={usedBytes} />
          <p className="text-sm text-muted-foreground">Foto papan tulis dan dokumen kuliah. Batas paket gratis 1 GB.</p>
        </div>
      </section>
    </section>
  );
}
