'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { QuickAddForm, type QuickAddFormProps } from '@/app/(app)/catat/quick-add-form';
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
import { deleteTransaction, updateTransaction } from '@/lib/money/actions';
import type { TransactionInput } from '@/lib/money/schemas';

export function EditTransaction({
  id,
  initial,
  ...formProps
}: Omit<QuickAddFormProps, 'onSubmit' | 'initial' | 'submitLabel'> & { id: string; initial: TransactionInput }) {
  const router = useRouter();
  const del = useAction();

  return (
    <div className="space-y-3">
      <QuickAddForm
        {...formProps}
        initial={initial}
        submitLabel="Simpan perubahan"
        onSubmit={async (input) => {
          const result = await updateTransaction(id, input);
          if (result.ok) router.push('/uang/riwayat');
          return result;
        }}
      />

      <AlertDialog>
        <AlertDialogTrigger render={<Button type="button" variant="destructive" className="h-12 w-full rounded-2xl" />}>
          <Trash2 aria-hidden="true" />
          Hapus transaksi
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus transaksi ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Saldo dompet akan dihitung ulang. Biaya admin transfer ikut terhapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={del.pending}
              onClick={() => del.run(() => deleteTransaction(id), () => router.push('/uang/riwayat'))}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <FormError message={del.error} />
    </div>
  );
}
