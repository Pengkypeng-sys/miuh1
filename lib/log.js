import { db, throwIfError } from './db';

const pad = (n) => String(n).padStart(2, '0');

// Format tanggal Jakarta jadi "dd/MM/yyyy" dan "HH:mm:ss" — padded, konsisten, gampang di-parse
export function tanggalJakarta(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(date).map(p => [p.type, p.value])
  );
  return {
    tanggal: `${pad(parts.day)}/${pad(parts.month)}/${parts.year}`,
    jam: `${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`,
  };
}

// Perubahan "uang masuk" dari 1 baris log_aktivitas (0 kalau bukan transaksi uang): setoran naik = +, hapus pembayaran
// dan tarik tabungan (tabungan dipakai bayar item lain — duitnya udah keitung masuk pas disetor) = -.
// Satu-satunya rumus uang masuk — dipakai Kas, Rekap, Dashboard.
export function deltaUangMasuk(r) {
  if (r.aksi === 'hapus-pembayaran') return -(Number(r.lama) || 0);
  const delta = (Number(r.baru) || 0) - (Number(r.lama) || 0);
  if (r.aksi === 'tarik-tabungan') return delta < 0 ? delta : 0;
  return ['submit-pembayaran', 'edit-manual', 'edit-langsung'].includes(r.aksi) && delta > 0 ? delta : 0;
}

export async function logAction(user, aksi, kelas, siswa, item, lama, baru, metode) {
  throwIfError(await db().from('log_aktivitas').insert({
    waktu: new Date().toISOString(), // timestamptz, instant tersimpan benar; ditampilin dalam Jakarta time pas dibaca
    user_name: user, aksi, kelas, siswa, item,
    lama: lama ?? '', baru: baru ?? '', metode: metode ?? '',
  }));
}
