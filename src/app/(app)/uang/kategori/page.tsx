import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { RenameForm } from '@/components/rename-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { renameCategory } from '@/lib/money/actions';
import { getCategories } from '@/lib/money/queries';
import type { CategoryKind, CategoryRow } from '@/lib/money/types';
import { AddCategoryForm } from './add-category-form';

export const metadata: Metadata = { title: 'Kategori · Pocketbook' };

function CategoryList({ title, kind, categories }: { title: string; kind: CategoryKind; categories: CategoryRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y">
          {categories.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="flex items-center gap-2">
                {c.name}
                {c.system_key && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">bawaan</span>
                )}
              </span>
              {!c.system_key && (
                <RenameForm name={c.name} label={`Nama baru kategori ${c.name}`} onRename={renameCategory.bind(null, c.id)} />
              )}
            </li>
          ))}
        </ul>
        <AddCategoryForm kind={kind} />
      </CardContent>
    </Card>
  );
}

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function KategoriPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <KategoriContent />
    </Suspense>
  );
}

async function KategoriContent() {
  const categories = await getCategories();

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link href="/uang" className="text-sm text-muted-foreground hover:underline">
          ‹ Uang
        </Link>
        <h1 className="text-2xl font-semibold">Kelola kategori</h1>
      </div>
      <CategoryList title="Pengeluaran" kind="expense" categories={categories.filter((c) => c.kind === 'expense')} />
      <CategoryList title="Pemasukan" kind="income" categories={categories.filter((c) => c.kind === 'income')} />
    </section>
  );
}
