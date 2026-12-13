import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/login/actions';

export default async function PengaturanPage() {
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
