-- Harga pembayaran beda tiap angkatan (siswa.angkatan). Baris di sini = pengecualian dari harga standar
-- (item_pembayaran.target); angkatan tanpa baris memakai harga standar. Untuk item SPP, baris ini mengalahkan
-- target SPP per kelas (spp_target). Jalankan sekali di Supabase SQL Editor. RLS dimatiin seperti tabel lain.
create table if not exists harga_angkatan (
  item_id bigint not null references item_pembayaran(id) on delete cascade,
  angkatan int not null,
  target numeric not null default 0,
  primary key (item_id, angkatan)
);
