'use client';

import { Camera, ImagePlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { addSessionPhoto } from '@/lib/kuliah/actions';
import { compressImage } from '@/lib/kuliah/compress-image';
import { STORAGE_BUCKET, photoPath } from '@/lib/kuliah/storage';
import { createBrowserClient } from '@/lib/supabase/client';

/**
 * Unggah foto papan tulis: dikompres di perangkat, diunggah langsung ke bucket privat
 * (dibatasi policy folder user), lalu metadatanya dicatat lewat server action.
 */
export function PhotoUploader({
  userId,
  sessionId,
  storageFull,
}: {
  userId: string;
  sessionId: string;
  storageFull: boolean;
}) {
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = progress !== null;

  async function upload(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length === 0 || busy) return;
    setError(null);
    const bucket = createBrowserClient().storage.from(STORAGE_BUCKET);
    let failed = 0;
    let lastError = '';

    for (const [i, file] of files.entries()) {
      setProgress({ current: i + 1, total: files.length });
      try {
        const { blob, width, height } = await compressImage(file);
        const path = photoPath(userId, sessionId, crypto.randomUUID());
        const uploaded = await bucket.upload(path, blob, { contentType: 'image/jpeg' });
        if (uploaded.error) throw new Error('Gagal mengunggah foto, coba lagi.');
        const saved = await addSessionPhoto(sessionId, { path, sizeBytes: blob.size, width, height });
        if (!saved.ok) {
          await bucket.remove([path]);
          throw new Error(saved.error);
        }
      } catch (e) {
        failed++;
        lastError = e instanceof Error ? e.message : 'Gagal mengunggah foto, coba lagi.';
      }
    }

    setProgress(null);
    if (failed > 0) setError(failed === files.length ? lastError : `${failed} dari ${files.length} foto gagal: ${lastError}`);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={storageFull || busy} onClick={() => camera.current?.click()}>
          <Camera aria-hidden="true" />
          {storageFull ? 'Penyimpanan penuh' : 'Ambil foto'}
        </Button>
        <Button type="button" variant="outline" disabled={storageFull || busy} onClick={() => gallery.current?.click()}>
          <ImagePlus aria-hidden="true" />
          Pilih dari galeri
        </Button>
      </div>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => void upload(e.currentTarget)}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => void upload(e.currentTarget)}
      />
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
        {progress ? `Mengunggah ${progress.current} dari ${progress.total}…` : ''}
      </p>
      <FormError message={error} />
    </div>
  );
}
