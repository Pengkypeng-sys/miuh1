import { db, throwIfError, fetchAllRows } from './db';
import { hitungStatus } from './target';
import { targetSebenarnya } from './format';
import { itemBerlaku } from './kelasNama';
import { muatHargaAngkatan, itemsUntukAngkatan } from './harga';

// Rincian per item buat 1 siswa: target, dibayar, kurang (0 kalau lunas). Dipake Rekap (panel Piutang)
// dan download tunggakan per kelas — satu rumus biar angkanya selalu sama.
// `items` = item yang berlaku buat kelas siswa itu, `pay` = { item_id: baris pembayaran }.
export function rincianTunggakan(items, pay) {
  return items.map(it => {
    const p = pay[it.id];
    const target = targetSebenarnya(it.nama, p?.keterangan, it.target);
    const lunas = hitungStatus(p?.nominal ?? '', target) === 'lunas';
    return { nama: it.nama, target, kurang: lunas ? 0 : Math.max(0, target - (Number(p?.nominal) || 0)) };
  });
}

// Item yang ikut nentuin status "Lunas" 1 siswa (dipake % Lunas di Rekap & download tunggakan per kelas).
// Tabungan Wajib sifatnya nabung sukarela, bukan kewajiban. PPDB/BUKU dipecah jadi banyak baris varian
// (tiap gelombang/jenis kelamin/kelas buku) tapi 1 siswa cuma kepake 1 varian — jangan tuntut siswa "lunas"
// di varian ORANG LAIN yang emang gak dia pilih. Item yang belum ada satu pun siswa sekelas yang bayar
// (`itemDibuka` = Set item_id yang udah ada setoran di kelas itu, misal ujian yang belum waktunya) juga gak dihitung.
export function itemWajibSiswa(applicableItems, pay, itemDibuka) {
  return applicableItems.filter(it =>
    it.nama !== 'TABUNGAN WAJIB'
    && (!(it.nama.startsWith('PPDB') || /^BUKU \d/.test(it.nama)) || pay[it.id])
    && itemDibuka.has(it.id)
  );
}

const rp = n => `Rp ${n.toLocaleString('id-ID')}`;

// Ringkasan tunggakan & lunas per kelas + rincian per siswa (item wajib saja). Dipakai download Excel
// dan /api/dashboard — satu rumus biar angkanya sama di mana-mana.
// Status: 'Lunas' (tunggakan 0), 'Menunggak', atau 'Belum ada tagihan' (belum ada item wajib yang kebuka).
export async function ringkasTunggakan(kelasList) {
  const [itemRows, siswaRows, harga] = await Promise.all([
    db().from('item_pembayaran').select('*').order('urutan').then(r => throwIfError(r)),
    db().from('siswa').select('id, nama, kelas, angkatan').in('kelas', kelasList).then(r => throwIfError(r)),
    muatHargaAngkatan(),
  ]);
  const pembayaranRows = siswaRows.length
    ? await fetchAllRows('pembayaran', 'siswa_id, item_id, nominal, keterangan', q => q.in('siswa_id', siswaRows.map(s => s.id)))
    : [];
  const payBySiswa = {};
  pembayaranRows.forEach(p => { (payBySiswa[p.siswa_id] ||= {})[p.item_id] = p; });
  // Item "kebuka" per kelas = minimal 1 siswa udah nyetor (sama kayak % Lunas di Rekap)
  const siswaKelas = Object.fromEntries(siswaRows.map(s => [s.id, s.kelas]));
  const dibukaPerKelas = {};
  pembayaranRows.forEach(p => { (dibukaPerKelas[siswaKelas[p.siswa_id]] ||= new Set()).add(p.item_id); });

  const perKelas = Object.fromEntries(kelasList.map(k => [k, { kelas: k, siswa: 0, lunas: 0, menunggak: 0, target: 0, terbayar: 0, tunggakan: 0 }]));
  const detail = [];
  siswaRows.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama, 'id')).forEach(s => {
    const pay = payBySiswa[s.id] || {};
    const applicable = itemsUntukAngkatan(itemRows.filter(it => itemBerlaku(it, s.kelas)), s.angkatan, harga);
    const rincian = rincianTunggakan(itemWajibSiswa(applicable, pay, dibukaPerKelas[s.kelas] || new Set()), pay);
    const target = rincian.reduce((sum, r) => sum + r.target, 0);
    const tunggakan = rincian.reduce((sum, r) => sum + r.kurang, 0);
    const k = perKelas[s.kelas];
    k.siswa++; k.target += target; k.terbayar += target - tunggakan; k.tunggakan += tunggakan;
    const status = tunggakan > 0 ? 'Menunggak' : rincian.length > 0 ? 'Lunas' : 'Belum ada tagihan';
    if (status !== 'Belum ada tagihan') k[status === 'Lunas' ? 'lunas' : 'menunggak']++;
    detail.push({
      kelas: s.kelas, siswa: s.nama, status, target, terbayar: target - tunggakan, tunggakan,
      item: rincian.filter(r => r.kurang > 0).map(r => `${r.nama} (${rp(r.kurang)})`).join(', '),
    });
  });
  return { ringkasan: Object.values(perKelas), detail };
}
