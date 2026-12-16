'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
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
import { useAction } from '@/components/use-action';
import { deleteTask } from '@/lib/kuliah/actions';
import type { TaskKind } from '@/lib/kuliah/types';

/** Hapus dengan konfirmasi, lalu kembali ke daftar tugas. */
export function DeleteTask({ id, kind }: { id: string; kind: TaskKind }) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger render={<Button type="button" variant="destructive" className="h-12 w-full rounded-2xl" />}>
          <Trash2 aria-hidden="true" />
          Hapus {kind}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus {kind} ini?</AlertDialogTitle>
            <AlertDialogDescription>Yang sudah dihapus tidak bisa dikembalikan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => deleteTask(id), () => router.push('/kuliah/tugas'))}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <FormError message={error} />
    </>
  );
}
