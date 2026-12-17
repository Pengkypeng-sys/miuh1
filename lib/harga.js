import { db } from './db';

// Harga item bisa beda tiap angkatan (siswa.angkatan). Tabel harga_angkatan (supabase-harga-angkatan.sql) berisi
// pengecualian dari harga standar item_pembayaran.target — angkatan tanpa baris pakai harga standar. Kalau tabelnya
// belum dibuat, semua pakai harga standar biar app gak mati. Key: `${item_id}|${angkatan}`, dan `spp|${angkatan}` buat item SPP.
export async function muatHargaAngkatan() {
  const [hasil, spp] = await Promise.all([
    db().from('harga_angkatan').select('item_id, angkatan, target'),
    db().from('item_pembayaran').select('id').eq('nama', 'SPP').maybeSingle(),
  ]);
  if (hasil.error) { console.error('Gagal ambil harga_angkatan (mungkin tabel belum dibuat):', hasil.error.message); return {}; }
  const harga = {};
  hasil.data.forEach(r => {
    const target = Number(r.target) || 0;
    harga[`${r.item_id}|${r.angkatan}`] = target;
    if (r.item_id === spp.data?.id) harga[`spp|${r.angkatan}`] = target;
  });
  return harga;
}

export const hargaItem = (item, angkatan, harga) => harga[`${item.id}|${angkatan}`] ?? (Number(item.target) || 0);

// Item dengan harga yang sudah disesuaikan angkatan siswa. SPP dilewati: targetnya per bulan, dipegang spp_target/hargaSpp.
export const itemsUntukAngkatan = (items, angkatan, harga) =>
  items.map(it => (it.nama === 'SPP' ? it : { ...it, target: hargaItem(it, angkatan, harga) }));

// Target SPP per bulan 1 siswa: harga angkatan kalau ada, kalau nggak target kelas (`targetKelas` = hasil targetSppDari).
export const hargaSpp = (angkatan, harga, targetKelas) => harga[`spp|${angkatan}`] ?? targetKelas;
