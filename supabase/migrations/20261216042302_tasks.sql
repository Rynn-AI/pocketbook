-- Tugas dan ujian per mata kuliah. Hanya menambah tabel baru.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  kind text not null check (kind in ('tugas', 'ujian')),
  title text not null check (length(trim(title)) > 0),
  due_on date not null,
  due_time time,
  location text,
  notes text,
  -- Hanya tugas yang dicentang; ujian selesai sendiri setelah harinya lewat.
  done_at timestamptz,
  created_at timestamptz not null default now(),
  check (kind = 'tugas' or done_at is null)
);

create index tasks_user_due_idx on public.tasks (user_id, due_on);
create index tasks_course_idx on public.tasks (course_id);

grant select, insert, update, delete on public.tasks to authenticated;

alter table public.tasks enable row level security;

create policy "tasks: milik sendiri" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
