-- Tanggal asli sesi otomatis menurut jadwal mingguan.
-- Diisi saat sesi otomatis dibuat dan tidak pernah berubah saat sesi digeser, supaya
-- penyusunan ulang jadwal tahu "slot" itu sudah terpakai dan tidak membuat sesi pengganti.
-- Sesi manual: null.

alter table public.class_sessions add column planned_on date;

comment on column public.class_sessions.planned_on is
  'Tanggal asli dari jadwal mingguan (sesi otomatis). Tidak berubah saat sesi digeser; null untuk sesi manual.';

-- Sesi otomatis yang sudah ada: tanggal aslinya tidak tercatat, pakai tanggalnya sekarang.
update public.class_sessions set planned_on = occurs_on where source = 'auto';
