'use server';

import { revalidatePath } from 'next/cache';
import type { ActionResult } from '@/lib/action-result';
import type { ZodType } from 'zod';
import { isUuid } from '@/lib/ids';
import { createClient } from '@/lib/supabase/server';
import { buildTransactionRows } from './build-rows';
import { nameInputSchema, transactionInputSchema, walletInputSchema } from './schemas';
import type { CategoryKind } from './types';

export type { ActionResult };

const SAVE_FAILED = 'Gagal menyimpan, coba lagi.';
const NOT_FOUND = 'Data tidak ditemukan.';
const SESSION_EXPIRED = 'Sesi berakhir. Silakan masuk lagi.';

type Parsed<T> = { ok: true; data: T } | { ok: false; error: string };

function parse<T>(schema: ZodType<T>, input: unknown): Parsed<T> {
  const r = schema.safeParse(input);
  return r.success ? { ok: true, data: r.data } : { ok: false, error: r.error.issues[0]?.message ?? 'Input tidak valid' };
}

function dbError(context: string, error: unknown): { ok: false; error: string } {
  console.error(`[actions] ${context}`, error);
  return { ok: false, error: SAVE_FAILED };
}

function done(): ActionResult {
  // Saldo, riwayat, ringkasan, dan default catat cepat semuanya bergantung pada data ini.
  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Klien Supabase + pastikan masih login (RLS tetap jadi penjaga utama). */
async function authed() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ? supabase : null;
}

async function adminFeeCategoryId(supabase: NonNullable<Awaited<ReturnType<typeof authed>>>) {
  const { data, error } = await supabase.from('categories').select('id').eq('system_key', 'admin_fee').single();
  if (error) throw error;
  return data.id;
}

// ===== Transaksi =====

/** Hasil membuat transaksi: `id` baris utama, untuk tombol Batalkan di catat cepat. */
export type CreatedResult = { ok: true; id: string } | { ok: false; error: string };

export async function createTransaction(input: unknown): Promise<CreatedResult> {
  const parsed = parse(transactionInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  let id: string;
  try {
    const feeCategory = parsed.data.kind === 'transfer' && parsed.data.fee ? await adminFeeCategoryId(supabase) : '';
    const { main, fee } = buildTransactionRows(parsed.data, feeCategory);

    const inserted = await supabase.from('transactions').insert(main).select('id').single();
    if (inserted.error) return dbError('createTransaction main', inserted.error);
    id = inserted.data.id;

    if (fee) {
      const feeInsert = await supabase
        .from('transactions')
        .insert({ ...fee, parent_transfer_id: inserted.data.id });
      if (feeInsert.error) {
        // Batalkan transfer supaya tidak ada transfer tanpa biaya adminnya.
        await supabase.from('transactions').delete().eq('id', inserted.data.id);
        return dbError('createTransaction fee', feeInsert.error);
      }
    }
  } catch (error) {
    return dbError('createTransaction', error);
  }
  done();
  return { ok: true, id };
}

export async function updateTransaction(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(transactionInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  try {
    const existing = await supabase.from('transactions').select('id, parent_transfer_id').eq('id', id).maybeSingle();
    if (existing.error) return dbError('updateTransaction read', existing.error);
    if (!existing.data || existing.data.parent_transfer_id) return { ok: false, error: NOT_FOUND };

    const feeCategory = parsed.data.kind === 'transfer' && parsed.data.fee ? await adminFeeCategoryId(supabase) : '';
    const { main, fee } = buildTransactionRows(parsed.data, feeCategory);

    // Ubah baris utama dulu: kalau gagal, belum ada yang berubah.
    const updated = await supabase.from('transactions').update(main).eq('id', id);
    if (updated.error) return dbError('updateTransaction main', updated.error);

    // Biaya admin lama selalu diganti (atau dibuang kalau transfer diubah jadi jenis lain).
    const removeFee = await supabase.from('transactions').delete().eq('parent_transfer_id', id);
    if (removeFee.error) return dbError('updateTransaction remove fee', removeFee.error);

    if (fee) {
      const feeInsert = await supabase.from('transactions').insert({ ...fee, parent_transfer_id: id });
      if (feeInsert.error) return dbError('updateTransaction fee', feeInsert.error);
    }
  } catch (error) {
    return dbError('updateTransaction', error);
  }
  return done();
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  // Baris biaya admin ikut terhapus lewat `on delete cascade`.
  const { error } = await supabase.from('transactions').delete().eq('id', id);
  if (error) return dbError('deleteTransaction', error);
  return done();
}

// ===== Dompet =====

export async function createWallet(input: unknown): Promise<ActionResult> {
  const parsed = parse(walletInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const { name, groupId, initialBalance, color } = parsed.data;
  const { error } = await supabase
    .from('wallets')
    .insert({ name, group_id: groupId, initial_balance: initialBalance, color: color ?? null });
  if (error) return dbError('createWallet', error);
  return done();
}

export async function updateWallet(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(walletInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const { name, groupId, initialBalance, color } = parsed.data;
  const { error } = await supabase
    .from('wallets')
    .update({ name, group_id: groupId, initial_balance: initialBalance, color: color ?? null })
    .eq('id', id);
  if (error) return dbError('updateWallet', error);
  return done();
}

export async function setWalletArchived(id: string, archived: boolean): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const { error } = await supabase.from('wallets').update({ archived: Boolean(archived) }).eq('id', id);
  if (error) return dbError('setWalletArchived', error);
  return done();
}

// ===== Grup dompet =====

export async function createWalletGroup(input: unknown): Promise<ActionResult> {
  const parsed = parse(nameInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const last = await supabase
    .from('wallet_groups')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last.error) return dbError('createWalletGroup read', last.error);

  const { error } = await supabase
    .from('wallet_groups')
    .insert({ name: parsed.data.name, sort_order: (last.data?.sort_order ?? -1) + 1 });
  if (error) return dbError('createWalletGroup', error);
  return done();
}

export async function renameWalletGroup(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(nameInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const { error } = await supabase.from('wallet_groups').update({ name: parsed.data.name }).eq('id', id);
  if (error) return dbError('renameWalletGroup', error);
  return done();
}

// ===== Kategori =====

export async function createCategory(kind: CategoryKind, input: unknown): Promise<ActionResult> {
  if (kind !== 'income' && kind !== 'expense') return { ok: false, error: 'Jenis kategori tidak valid' };
  const parsed = parse(nameInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const last = await supabase
    .from('categories')
    .select('sort_order')
    .eq('kind', kind)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last.error) return dbError('createCategory read', last.error);

  const { error } = await supabase
    .from('categories')
    .insert({ kind, name: parsed.data.name, sort_order: (last.data?.sort_order ?? -1) + 1 });
  if (error) return dbError('createCategory', error);
  return done();
}

export async function renameCategory(id: string, input: unknown): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND };
  const parsed = parse(nameInputSchema, input);
  if (!parsed.ok) return parsed;
  const supabase = await authed();
  if (!supabase) return { ok: false, error: SESSION_EXPIRED };

  const current = await supabase.from('categories').select('system_key').eq('id', id).maybeSingle();
  if (current.error) return dbError('renameCategory read', current.error);
  if (!current.data) return { ok: false, error: NOT_FOUND };
  if (current.data.system_key) return { ok: false, error: 'Kategori bawaan tidak bisa diubah' };

  const { error } = await supabase.from('categories').update({ name: parsed.data.name }).eq('id', id);
  if (error) return dbError('renameCategory', error);
  return done();
}
