import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { RenameForm } from '@/components/rename-form';
import { CategoryIcon } from '@/components/money/category-icon';
import { renameCategory } from '@/lib/money/actions';
import { getCategories } from '@/lib/money/queries';
import type { CategoryKind, CategoryRow } from '@/lib/money/types';
import { AddCategoryForm } from './add-category-form';

export const metadata: Metadata = { title: 'Kategori · Pocketbook' };

function CategoryList({ title, kind, categories }: { title: string; kind: CategoryKind; categories: CategoryRow[] }) {
  const headingId = `kategori-${kind}`;
  return (
    <section aria-labelledby={headingId}>
      <SectionHeading id={headingId} title={title} />
      <div className="surface p-2">
        <ul>
          {categories.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl px-2 py-1.5">
              <span className="flex min-w-0 items-center gap-3">
                <CategoryIcon name={c.name} kind={kind} className="size-9" />
                <span className="truncate font-medium">{c.name}</span>
                {c.system_key && (
                  <span className="shrink-0 rounded-full bg-foreground/8 px-2 py-0.5 text-xs text-muted-foreground">bawaan</span>
                )}
              </span>
              {!c.system_key && (
                <RenameForm name={c.name} label={`Nama baru kategori ${c.name}`} onRename={renameCategory.bind(null, c.id)} />
              )}
            </li>
          ))}
        </ul>
        <div className="border-t px-2 pt-3 pb-1">
          <AddCategoryForm kind={kind} />
        </div>
      </div>
    </section>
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
    <section>
      <PageHeader title="Kategori" back={{ href: '/uang', label: 'Uang' }} />
      <div className="space-y-7">
        <CategoryList title="Pengeluaran" kind="expense" categories={categories.filter((c) => c.kind === 'expense')} />
        <CategoryList title="Pemasukan" kind="income" categories={categories.filter((c) => c.kind === 'income')} />
      </div>
    </section>
  );
}
