-- Pocketbook: skema bagian Kuliah (spec §5.4).
-- Setiap tabel punya user_id + RLS per user. File disimpan di bucket privat `kuliah`.

-- ===== Tabel =====

create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

-- Paling banyak satu semester aktif per user.
create unique index semesters_one_active on public.semesters (user_id) where is_active;

create table public.semester_breaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  semester_id uuid not null references public.semesters on delete cascade,
  starts_on date not null,
  ends_on date not null,
  label text,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  semester_id uuid not null references public.semesters on delete restrict,
  name text not null check (length(trim(name)) > 0),
  code text,
  lecturer text,
  color text not null,
  created_at timestamptz not null default now()
);

create table public.course_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  location text,
  class_code text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  schedule_id uuid references public.course_schedules on delete set null,
  number int not null check (number > 0),
  occurs_on date not null,
  start_time time not null,
  end_time time not null,
  location text,
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  source text not null check (source in ('auto', 'manual')),
  edited boolean not null default false,
  topic text,
  notes text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table public.session_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  session_id uuid not null references public.class_sessions on delete cascade,
  storage_path text not null unique,
  size_bytes bigint not null check (size_bytes > 0),
  width int not null,
  height int not null,
  created_at timestamptz not null default now()
);

create table public.course_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  title text not null,
  file_name text not null,
  mime_type text not null,
  storage_path text not null unique,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);

create index class_sessions_user_occurs_idx on public.class_sessions (user_id, occurs_on);
create index class_sessions_course_idx on public.class_sessions (course_id);
create index courses_semester_idx on public.courses (semester_id);
create index session_photos_session_idx on public.session_photos (session_id);
create index course_documents_course_idx on public.course_documents (course_id);

-- ===== Hak akses Data API =====

grant select, insert, update, delete on
  public.semesters, public.semester_breaks, public.courses, public.course_schedules,
  public.class_sessions, public.session_photos, public.course_documents
  to authenticated;

-- ===== Row Level Security =====

alter table public.semesters enable row level security;
alter table public.semester_breaks enable row level security;
alter table public.courses enable row level security;
alter table public.course_schedules enable row level security;
alter table public.class_sessions enable row level security;
alter table public.session_photos enable row level security;
alter table public.course_documents enable row level security;

create policy "semesters: milik sendiri" on public.semesters for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "semester_breaks: milik sendiri" on public.semester_breaks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "courses: milik sendiri" on public.courses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "course_schedules: milik sendiri" on public.course_schedules for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "class_sessions: milik sendiri" on public.class_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "session_photos: milik sendiri" on public.session_photos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "course_documents: milik sendiri" on public.course_documents for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ===== Storage: bucket privat `kuliah` =====
-- Path selalu `<user_id>/...`; user hanya bisa membaca/menulis folder miliknya.
-- Batas 10 MiB per file (dokumen); foto sudah dikompres di perangkat.

insert into storage.buckets (id, name, public, file_size_limit)
values ('kuliah', 'kuliah', false, 10485760);

create policy "kuliah: hanya folder sendiri" on storage.objects for all to authenticated
  using (bucket_id = 'kuliah' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'kuliah' and (storage.foldername(name))[1] = (select auth.uid())::text);
