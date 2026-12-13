'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { useAction } from '@/components/use-action';
import { deleteSessionPhoto } from '@/lib/kuliah/actions';
import type { SessionPhotoRow } from '@/lib/kuliah/types';

type Photo = SessionPhotoRow & { url: string };

/** Grid thumbnail foto papan tulis; ketuk untuk memperbesar atau menghapus. */
export function PhotoGallery({ photos }: { photos: Photo[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { run, pending, error, setError } = useAction();
  const index = photos.findIndex((p) => p.id === openId);
  const open = index >= 0 ? photos[index] : null;

  if (photos.length === 0) return <p className="text-sm text-muted-foreground">Belum ada foto.</p>;

  return (
    <>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setOpenId(p.id);
              }}
              className="block aspect-square w-full overflow-hidden rounded-xl bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {/* Signed URL dari bucket privat (berlaku 1 jam): next/image tidak bisa mengoptimasi URL sementara ini. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt={`Foto papan tulis ${i + 1}`}
                width={p.width}
                height={p.height}
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] sm:max-w-3xl">
          {open && (
            <>
              <DialogTitle>Foto papan tulis {index + 1}</DialogTitle>
              {/* eslint-disable-next-line @next/next/no-img-element -- signed URL sementara, lihat di atas */}
              <img
                src={open.url}
                alt={`Foto papan tulis ${index + 1}, ukuran penuh`}
                width={open.width}
                height={open.height}
                className="max-h-[70dvh] w-full rounded-lg object-contain"
              />
              <FormError message={error} />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpenId(null)}>
                  Tutup
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending}
                  onClick={() => run(() => deleteSessionPhoto(open.id), () => setOpenId(null))}
                >
                  <Trash2 aria-hidden="true" />
                  Hapus foto
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
