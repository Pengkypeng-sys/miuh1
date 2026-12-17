import { db, throwIfError } from './db';

const NAMA_ITEM_TABUNGAN = 'TABUNGAN WAJIB';

// Kurangi saldo Tabungan Wajib siswa buat bayar item lain. Balikin { itemId, saldoLama, saldoBaru } atau { pesan } kalau gagal.
// Update pakai compare-and-swap (hanya kalau saldo belum berubah sejak dibaca) biar 2 penarikan bareng
// gak sama-sama lolos dari saldo yang sama; coba ulang 3x kalau ada yang nyerobot.
export async function tarikTabungan(siswaId, jumlah, waktuIso) {
  const item = throwIfError(await db().from('item_pembayaran').select('id').eq('nama', NAMA_ITEM_TABUNGAN).maybeSingle());
  if (!item) return { pesan: 'Item Tabungan Wajib belum ada — belum ada saldo yang bisa dipakai' };

  for (let i = 0; i < 3; i++) {
    const row = throwIfError(await db().from('pembayaran').select('nominal').eq('siswa_id', siswaId).eq('item_id', item.id).maybeSingle());
    const saldo = Number(row?.nominal) || 0;
    if (saldo < jumlah) return { pesan: `Saldo Tabungan Wajib Rp ${saldo.toLocaleString('id-ID')} kurang dari Rp ${jumlah.toLocaleString('id-ID')}` };
    const terupdate = throwIfError(await db().from('pembayaran')
      .update({ nominal: saldo - jumlah, terakhir_diisi: waktuIso })
      .eq('siswa_id', siswaId).eq('item_id', item.id).eq('nominal', saldo).select('nominal'));
    if (terupdate.length) return { itemId: item.id, saldoLama: saldo, saldoBaru: saldo - jumlah };
  }
  return { pesan: 'Saldo Tabungan Wajib sedang berubah, coba simpan lagi' };
}

// Balikin saldo yang tadi ditarik kalau pembayaran item-nya gagal disimpan (atomic increment).
export async function kembalikanTabungan(siswaId, itemId, jumlah, waktuIso) {
  throwIfError(await db().rpc('increment_pembayaran', { p_siswa_id: siswaId, p_item_id: itemId, p_delta: jumlah, p_keterangan: null, p_terakhir_diisi: waktuIso }));
}
