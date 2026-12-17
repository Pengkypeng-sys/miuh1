import { NextResponse } from 'next/server';
import { db, throwIfError, fetchAllRows, daftarKelas } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { tanggalJakarta, deltaUangMasuk } from '@/lib/log';
import { ringkasTunggakan } from '@/lib/tunggakan';
import { BULAN_LIST } from '@/lib/format';
import { targetSppDari } from '@/lib/kelasNama';
import { muatHargaAngkatan, hargaSpp } from '@/lib/harga';
import { DEMO_MODE } from '@/lib/demoData';

const AKSI_BAYAR = ['submit-pembayaran', 'edit-manual', 'edit-langsung'];

// Data tab Dashboard (baca-saja): ringkasan tunggakan/lunas per kelas, siswa menunggak, SPP per bulan vs
// target, dan pembayaran terbaru. Rumus tunggakan sama dengan download Excel (lib/tunggakan.js).
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin' }, { status: 403 });
  if (DEMO_MODE) return NextResponse.json({ kosong: true });

  try {
    const [, bulan, tahun] = tanggalJakarta().tanggal.split('/').map(Number);
    const awalBulanIso = new Date(`${tahun}-${String(bulan).padStart(2, '0')}-01T00:00:00+07:00`).toISOString();
    const kelasList = await daftarKelas();

    const [{ ringkasan, detail }, siswaRows, sppRows, targetRows, logRows, logBulanIni] = await Promise.all([
      ringkasTunggakan(kelasList),
      fetchAllRows('siswa', 'id, kelas, angkatan, yatim', q => q.in('kelas', kelasList)),
      fetchAllRows('spp_bulanan', 'siswa_id, bulan, nominal', q => q.eq('tahun', tahun)),
      db().from('spp_target').select('kelas, target').then(r => throwIfError(r)),
      db().from('log_aktivitas').select('waktu, aksi, kelas, siswa, item, lama, baru').in('aksi', AKSI_BAYAR).order('waktu', { ascending: false }).limit(60).then(r => throwIfError(r)),
      fetchAllRows('log_aktivitas', 'aksi, lama, baru', q => q.gte('waktu', awalBulanIso).in('aksi', [...AKSI_BAYAR, 'hapus-pembayaran', 'tarik-tabungan'])),
    ]);
    const harga = await muatHargaAngkatan();
    // Target SPP/bulan = siswa non-yatim x target SPP-nya (harga angkatan, atau target kelas; yatim SPP gratis).
    const targetKelas = Object.fromEntries(targetRows.map(r => [r.kelas, Number(r.target) || 0]));
    const siswaMap = Object.fromEntries(siswaRows.map(s => [s.id, s]));
    const targetBulan = siswaRows.reduce((sum, s) => sum + (s.yatim ? 0 : hargaSpp(s.angkatan, harga, targetSppDari(targetKelas, s.kelas))), 0);
    const terbayarBulan = Array(12).fill(0);
    sppRows.forEach(r => {
      const s = siswaMap[r.siswa_id];
      if (s && !s.yatim && r.bulan >= 1 && r.bulan <= 12) terbayarBulan[r.bulan - 1] += Number(r.nominal) || 0;
    });
    const sppBulanan = terbayarBulan.map((terbayar, i) => ({ bulan: i + 1, terbayar, target: targetBulan }));

    const terbaru = logRows
      .map(r => ({ ...r, nominal: (Number(r.baru) || 0) - (Number(r.lama) || 0) }))
      .filter(r => r.nominal > 0)
      .slice(0, 12)
      .map(r => ({ ...tanggalJakarta(new Date(r.waktu)), kelas: r.kelas, siswa: r.siswa, item: r.item, nominal: r.nominal }));

    const totals = ringkasan.reduce((t, k) => {
      for (const key of Object.keys(t)) t[key] += k[key];
      return t;
    }, { siswa: 0, lunas: 0, menunggak: 0, target: 0, terbayar: 0, tunggakan: 0 });

    // Uang masuk bulan ini — rumus bersama (lib/log.js deltaUangMasuk).
    const pembayaranBulanIni = logBulanIni.reduce((sum, r) => sum + deltaUangMasuk(r), 0);

    return NextResponse.json({
      tahun, totals, perKelas: ringkasan, sppBulanan, terbaru, bulanIni: { label: `${BULAN_LIST[bulan - 1]} ${tahun}`, total: pembayaranBulanIni },
      siswaTunggakan: detail.filter(d => d.status === 'Menunggak').sort((a, b) => b.tunggakan - a.tunggakan)
        .map(d => ({ siswa: d.siswa, kelas: d.kelas, tunggakan: d.tunggakan, item: d.item })),
    });
  } catch (e) {
    console.error('GET /api/dashboard gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal ambil data dashboard: ' + e.message }, { status: 500 });
  }
}
