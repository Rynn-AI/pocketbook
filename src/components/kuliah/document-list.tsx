'use client';

import { Download, ExternalLink, FileText, Trash2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { FormError } from '@/components/form-error';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import { addCourseDocument, deleteCourseDocument } from '@/lib/kuliah/actions';
import { STORAGE_BUCKET, documentPath, formatBytes, validateDocumentFile } from '@/lib/kuliah/storage';
import type { CourseDocumentRow } from '@/lib/kuliah/types';
import { createBrowserClient } from '@/lib/supabase/client';

/** url/downloadUrl null kalau tautan tidak bisa dibuat (misalnya objeknya hilang). */
type Doc = CourseDocumentRow & { url: string | null; downloadUrl: string | null };

const linkClass =
  'inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-primary-ink hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

function DocumentItem({ doc }: { doc: Doc }) {
  const { run, pending, error } = useAction();
  return (
    <li className="space-y-1 rounded-2xl px-3 py-2.5">
      <div className="flex items-start gap-3">
        <FileText aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{doc.title}</p>
          <p className="truncate text-sm text-muted-foreground">
            {doc.file_name} · {formatBytes(doc.size_bytes)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-1">
        {doc.url && doc.downloadUrl ? (
          <>
            <a href={doc.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
              <ExternalLink aria-hidden="true" className="size-4" />
              Buka
            </a>
            <a href={doc.downloadUrl} className={linkClass}>
              <Download aria-hidden="true" className="size-4" />
              Unduh
            </a>
          </>
        ) : (
          <span className="inline-flex h-9 items-center px-2.5 text-sm text-destructive">File tidak ditemukan</span>
        )}
        <AlertDialog>
          <AlertDialogTrigger render={<Button type="button" variant="ghost" size="sm" className="text-destructive" />}>
            <Trash2 aria-hidden="true" />
            Hapus
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus dokumen ini?</AlertDialogTitle>
              <AlertDialogDescription>
                {doc.title} ({doc.file_name}) akan dihapus permanen dari penyimpanan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={pending} onClick={() => run(() => deleteCourseDocument(doc.id))}>
                Hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <FormError message={error} />
    </li>
  );
}

/** Dokumen penting satu mata kuliah: unggah (langsung ke bucket privat), buka, unduh, hapus. */
export function DocumentList({
  userId,
  courseId,
  documents,
  storageFull,
}: {
  userId: string;
  courseId: string;
  documents: Doc[];
  storageFull: boolean;
}) {
  const id = useId();
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError('Judul dokumen wajib diisi');
    if (!file) return setError('Pilih file dulu');
    const invalid = validateDocumentFile(file);
    if (invalid) return setError(invalid);

    setUploading(true);
    const bucket = createBrowserClient().storage.from(STORAGE_BUCKET);
    const path = documentPath(userId, courseId, crypto.randomUUID(), file.name);
    const mimeType = file.type || 'application/octet-stream';
    try {
      const uploaded = await bucket.upload(path, file, { contentType: mimeType });
      if (uploaded.error) throw new Error('Gagal mengunggah dokumen, coba lagi.');
      const saved = await addCourseDocument(courseId, { title, path, fileName: file.name, mimeType, sizeBytes: file.size });
      if (!saved.ok) {
        await bucket.remove([path]);
        throw new Error(saved.error);
      }
      setTitle('');
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengunggah dokumen, coba lagi.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      {documents.length === 0 ? (
        <p className="surface p-5 text-sm text-muted-foreground">Belum ada dokumen.</p>
      ) : (
        <ul className="surface space-y-0.5 p-1.5">
          {documents.map((d) => (
            <DocumentItem key={d.id} doc={d} />
          ))}
        </ul>
      )}

      <form
        // Validasi sendiri (judul, file, ukuran) supaya pesannya selalu berbahasa Indonesia.
        noValidate
        className="surface grid gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!uploading) void submit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-title`}>Judul dokumen</Label>
          <Input
            id={`${id}-title`}
            value={title}
            maxLength={80}
            placeholder="Proposal proyek kelompok"
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-file`}>File</Label>
          <Input
            ref={fileInput}
            id={`${id}-file`}
            type="file"
            onChange={(e) => {
              setError(null);
              setFile(e.currentTarget.files?.[0] ?? null);
            }}
            className="h-auto py-2"
            required
          />
          <p className="text-xs text-muted-foreground">Maksimal 10 MB per file.</p>
        </div>
        <div>
          <Button type="submit" disabled={uploading || storageFull}>
            <Upload aria-hidden="true" />
            {storageFull ? 'Penyimpanan penuh' : uploading ? 'Mengunggah…' : 'Unggah'}
          </Button>
        </div>
        <FormError message={error} />
      </form>
    </div>
  );
}
