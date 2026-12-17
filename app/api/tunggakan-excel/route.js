import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { daftarKelas } from '@/lib/db';
import { getSession, kelasDiizinkan } from '@/lib/auth';
import { tanggalJakarta } from '@/lib/log';
import { ringkasTunggakan } from '@/lib/tunggakan';
import { DEMO_MODE } from '@/lib/demoData';

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A7A4C' } };
const TOTAL_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE7F3EC' } };
const HEADER_FONT = { bold: true, color: { argb: 'FFFFFFFF' } };
const CURRENCY = '#,##0';
const THIN = { style: 'thin', color: { argb: 'FFB9D4C4' } };
const BORDER_ALL = { top: THIN, left: THIN, bottom: THIN, right: THIN };

// Excel tunggakan & lunas per kelas: sheet "Ringkasan Kelas" (jumlah siswa lunas/menunggak + total Rp)
// dan sheet "Detail Siswa". Item yang dihitung sama dengan % Lunas di Rekap (item wajib saja); Lunas = tunggakan 0.
// ?kelas=NAMA → 1 kelas, kosong → semua kelas (guru dikunci ke kelasnya).
export async function GET(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });

  const kelasParam = new URL(req.url).searchParams.get('kelas') || '';
  let ringkasan = [], detail = [];

  if (DEMO_MODE) {
    ringkasan = [{ kelas: 'KELAS 1', siswa: 2, lunas: 1, menunggak: 1, target: 300000, terbayar: 150000, tunggakan: 150000 }];
    detail = [{ kelas: 'KELAS 1', siswa: 'Contoh Siswa', status: 'Menunggak', target: 150000, terbayar: 0, tunggakan: 150000, item: 'SPP (Rp 150.000)' }];
  } else {
    try {
      const semuaKelas = await daftarKelas();
      const kelasList = session.role === 'guru' && session.kelas ? [session.kelas] : kelasParam ? [kelasParam] : semuaKelas;
      if (!kelasList.every(k => semuaKelas.includes(k) && kelasDiizinkan(session, k))) {
        return NextResponse.json({ sukses: false, pesan: 'Kelas gak valid' }, { status: 400 });
      }

      ({ ringkasan, detail } = await ringkasTunggakan(kelasList));
    } catch (e) {
      console.error('GET /api/tunggakan-excel gagal:', e);
      return NextResponse.json({ sukses: false, pesan: 'Gagal buat Excel tunggakan: ' + e.message }, { status: 500 });
    }
  }

  const wb = new ExcelJS.Workbook();
  const tambahSheet = (nama, kolom, rows, kolomRp, totalKey) => {
    const ws = wb.addWorksheet(nama);
    ws.columns = kolom;
    ws.getRow(1).eachCell(c => { c.fill = HEADER_FILL; c.font = HEADER_FONT; c.alignment = { vertical: 'middle', horizontal: 'center' }; c.border = BORDER_ALL; });
    rows.forEach(r => ws.addRow(r).eachCell(c => { c.border = BORDER_ALL; }));
    if (totalKey) {
      const total = ws.addRow({ [kolom[0].key]: 'TOTAL', ...Object.fromEntries(totalKey.map(k => [k, rows.reduce((s, r) => s + r[k], 0)])) });
      total.eachCell({ includeEmpty: true }, c => { c.font = { bold: true }; c.fill = TOTAL_FILL; c.border = BORDER_ALL; });
    }
    kolomRp.forEach(key => { ws.getColumn(key).numFmt = CURRENCY; });
  };

  tambahSheet('Ringkasan Kelas', [
    { header: 'Kelas', key: 'kelas', width: 18 },
    { header: 'Jumlah Siswa', key: 'siswa', width: 14 },
    { header: 'Siswa Lunas', key: 'lunas', width: 14 },
    { header: 'Siswa Menunggak', key: 'menunggak', width: 18 },
    { header: 'Total Target', key: 'target', width: 16 },
    { header: 'Total Terbayar', key: 'terbayar', width: 16 },
    { header: 'Total Tunggakan', key: 'tunggakan', width: 16 },
  ], ringkasan, ['target', 'terbayar', 'tunggakan'], ['siswa', 'lunas', 'menunggak', 'target', 'terbayar', 'tunggakan']);

  tambahSheet('Detail Siswa', [
    { header: 'Kelas', key: 'kelas', width: 18 },
    { header: 'Siswa', key: 'siswa', width: 30 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Total Target', key: 'target', width: 16 },
    { header: 'Terbayar', key: 'terbayar', width: 16 },
    { header: 'Tunggakan', key: 'tunggakan', width: 16 },
    { header: 'Item Menunggak', key: 'item', width: 60 },
  ], detail, ['target', 'terbayar', 'tunggakan']);

  const buffer = await wb.xlsx.writeBuffer();
  const namaFile = `tunggakan-${(kelasParam || 'semua-kelas').replace(/[^A-Za-z0-9]+/g, '-')}-${tanggalJakarta().tanggal.replace(/\//g, '-')}.xlsx`;
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${namaFile}"`,
    },
  });
}
