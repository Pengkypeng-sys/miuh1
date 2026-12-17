-- Kelas tambahan bernama (misal "KELAS 1A", "KELAS 6 PUTRA") — di luar 6 kelas baku (KELAS 1..6).
-- Jalankan sekali di Supabase SQL Editor. RLS dimatiin seperti tabel lain (akses lewat service role).
create table if not exists kelas_tambahan (
  nama text primary key,
  created_at timestamptz default now()
);
