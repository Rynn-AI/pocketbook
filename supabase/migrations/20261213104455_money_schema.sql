-- Pocketbook: skema bagian Uang.
-- Setiap tabel punya user_id + RLS per user (spec §5.2). Saldo tidak disimpan (spec §5.3).

-- ===== Tabel =====

create table public.wallet_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  group_id uuid not null references public.wallet_groups on delete restrict,
  name text not null check (length(trim(name)) > 0),
  initial_balance bigint not null default 0,
  color text,
  icon text,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  name text not null check (length(trim(name)) > 0),
  sort_order int not null default 0,
  system_key text,
  created_at timestamptz not null default now(),
  unique (user_id, system_key)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  amount bigint not null check (amount > 0),
  wallet_id uuid not null references public.wallets on delete restrict,
  to_wallet_id uuid references public.wallets on delete restrict,
  category_id uuid references public.categories on delete restrict,
  occurred_on date not null,
  note text,
  parent_transfer_id uuid references public.transactions on delete cascade,
  created_at timestamptz not null default now(),
  constraint transfer_has_destination check ((kind = 'transfer') = (to_wallet_id is not null)),
  constraint transfer_distinct_wallets check (to_wallet_id is null or to_wallet_id <> wallet_id),
  constraint transfer_has_no_category check ((kind = 'transfer') = (category_id is null))
);

create index transactions_user_occurred_idx on public.transactions (user_id, occurred_on desc);
create index wallets_user_idx on public.wallets (user_id);
create index categories_user_idx on public.categories (user_id);
create index transactions_parent_idx on public.transactions (parent_transfer_id);

-- ===== Hak akses Data API =====
-- Eksplisit, supaya tetap jalan di proyek yang tidak otomatis membuka tabel baru ke API.
-- Hanya untuk user yang login; RLS di bawah tetap membatasi ke baris miliknya sendiri.

grant select, insert, update, delete on
  public.wallet_groups, public.wallets, public.categories, public.transactions
  to authenticated;

-- ===== Row Level Security =====

alter table public.wallet_groups enable row level security;
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

create policy "wallet_groups: milik sendiri" on public.wallet_groups
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "wallets: milik sendiri" on public.wallets
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "categories: milik sendiri" on public.categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "transactions: milik sendiri" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== Data default untuk setiap user baru =====

create or replace function public.seed_user_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.wallet_groups (user_id, name, sort_order) values
    (new.id, 'Cash', 0),
    (new.id, 'Bank', 1),
    (new.id, 'E-wallet', 2),
    (new.id, 'Tabungan', 3);

  insert into public.categories (user_id, kind, name, sort_order, system_key) values
    (new.id, 'expense', 'Makan & Minum', 0, null),
    (new.id, 'expense', 'Transport', 1, null),
    (new.id, 'expense', 'Kos', 2, null),
    (new.id, 'expense', 'Kuliah', 3, null),
    (new.id, 'expense', 'Pulsa & Internet', 4, null),
    (new.id, 'expense', 'Belanja', 5, null),
    (new.id, 'expense', 'Hiburan', 6, null),
    (new.id, 'expense', 'Biaya admin', 7, 'admin_fee'),
    (new.id, 'expense', 'Lainnya', 8, null),
    (new.id, 'income', 'Uang saku', 0, null),
    (new.id, 'income', 'Kerja', 1, null),
    (new.id, 'income', 'Hadiah', 2, null),
    (new.id, 'income', 'Lainnya', 3, null);

  return new;
end;
$$;

-- Fungsi trigger tidak perlu bisa dipanggil lewat API.
revoke execute on function public.seed_user_defaults() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.seed_user_defaults();
