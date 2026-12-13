import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Pengaturan</h1>
      <Card>
        <CardHeader>
          <CardTitle>Akun</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm">
            <span className="text-muted-foreground">Email: </span>
            {data.user?.email ?? '-'}
          </p>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              Keluar
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
