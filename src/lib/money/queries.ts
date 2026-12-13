import 'server-only';
import { monthBounds } from '@/lib/dates';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import { isUuid } from '@/lib/ids';
import { createClient } from '@/lib/supabase/server';
import type { CategoryKind, CategoryRow, TxKind, TxRow, WalletGroupRow, WalletRow } from './types';

const TX_COLUMNS =
  'id, kind, amount, wallet_id, to_wallet_id, category_id, occurred_on, note, parent_transfer_id, created_at';

type RawTx = Omit<TxRow, 'kind'> & { kind: string };
const toTx = (r: RawTx): TxRow => ({ ...r, kind: r.kind as TxKind });

function fail(what: string, error: unknown): never {
  console.error(`Gagal memuat ${what}`, error);
  throw new Error(`Gagal memuat ${what}.`);
}

export async function getWalletData(): Promise<{ groups: WalletGroupRow[]; wallets: WalletRow[] }> {
  const supabase = await createClient();
  const [groups, wallets] = await Promise.all([
    supabase.from('wallet_groups').select('id, name, sort_order').order('sort_order').order('created_at'),
    supabase
      .from('wallets')
      .select('id, group_id, name, initial_balance, color, icon, archived')
      .order('created_at'),
  ]);
  if (groups.error) fail('grup dompet', groups.error);
  if (wallets.error) fail('dompet', wallets.error);
  return { groups: groups.data, wallets: wallets.data };
}

export async function getCategories(): Promise<CategoryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, kind, name, sort_order, system_key')
    .order('sort_order')
    .order('created_at');
  if (error) fail('kategori', error);
  return data.map((c) => ({ ...c, kind: c.kind as CategoryKind }));
}

/** Semua transaksi (di-paging per 1000 baris), terbaru dulu. */
export async function getAllTransactions(): Promise<TxRow[]> {
  const supabase = await createClient();
  const rows = await fetchAllPages(async (from, to) => {
    const { data, error } = await supabase
      .from('transactions')
      .select(TX_COLUMNS)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to);
    if (error) fail('transaksi', error);
    return data;
  });
  return rows.map(toTx);
}

/** Transaksi satu bulan, opsional difilter dompet (asal atau tujuan) dan kategori. */
export async function getTransactions(f: {
  month: string;
  walletId?: string;
  categoryId?: string;
}): Promise<TxRow[]> {
  const supabase = await createClient();
  const { start, endExclusive } = monthBounds(f.month);
  const rows = await fetchAllPages(async (from, to) => {
    let q = supabase
      .from('transactions')
      .select(TX_COLUMNS)
      .gte('occurred_on', start)
      .lt('occurred_on', endExclusive);
    // isUuid mencegah nilai aneh dari URL masuk ke filter `.or(...)`.
    if (isUuid(f.walletId)) q = q.or(`wallet_id.eq.${f.walletId},to_wallet_id.eq.${f.walletId}`);
    if (isUuid(f.categoryId)) q = q.eq('category_id', f.categoryId);
    const { data, error } = await q
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to);
    if (error) fail('transaksi', error);
    return data;
  });
  return rows.map(toTx);
}

/**
 * Satu transaksi beserta baris biaya adminnya. Kalau `id` adalah baris biaya
 * admin, yang dikembalikan adalah transfer induknya.
 */
export async function getTransaction(id: string): Promise<{ main: TxRow; fee: TxRow | null } | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from('transactions').select(TX_COLUMNS).eq('id', id).maybeSingle();
  if (error) fail('transaksi', error);
  if (!data) return null;
  if (data.parent_transfer_id) return getTransaction(data.parent_transfer_id);

  const fee = await supabase
    .from('transactions')
    .select(TX_COLUMNS)
    .eq('parent_transfer_id', data.id)
    .order('created_at')
    .limit(1)
    .maybeSingle();
  if (fee.error) fail('biaya admin', fee.error);
  return { main: toTx(data), fee: fee.data ? toTx(fee.data) : null };
}

export async function getAdminFeeCategoryId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id')
    .eq('system_key', 'admin_fee')
    .single();
  if (error) fail('kategori biaya admin', error);
  return data.id;
}
