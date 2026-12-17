import { NextResponse } from 'next/server';
import { db, throwIfError, daftarKelas, fetchAllRows } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { logAction } from '@/lib/log';
import { DEMO_MODE } from '@/lib/demoData';

// Daftar angkatan aktif + harga per item per angkatan (tabel harga_angkatan = pengecualian dari harga standar).
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin' }, { status: 403 });
  if (DEMO_MODE) return NextResponse.json({ tersedia: false, angkatan: [], items: [], harga: {} });

  try {
    const kelasList = await daftarKelas();
    const [items, siswa, hargaRes] = await Promise.all([
      db().from('item_pembayaran').select('id, nama, target').order('urutan').then(r => throwIfError(r)),
      fetchAllRows('siswa', 'angkatan', q => q.in('kelas', kelasList)),
      db().from('harga_angkatan').select('item_id, angkatan, target'),
    ]);
    const tersedia = !hargaRes.error; // tabel belum dibuat -> UI nampilin petunjuk jalanin SQL-nya
    const harga = Object.fromEntries((hargaRes.data || []).map(r => [`${r.item_id}|${r.angkatan}`, Number(r.target) || 0]));
    const angkatan = [...new Set([...siswa.map(s => s.angkatan), ...(hargaRes.data || []).map(r => r.angkatan)].filter(Number.isInteger))].sort((a, b) => b - a);
    return NextResponse.json({ tersedia, angkatan, items: items.map(i => ({ id: i.id, nama: i.nama, standar: Number(i.target) || 0 })), harga });
  } catch (e) {
    console.error('GET /api/harga-angkatan gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal ambil harga angkatan: ' + e.message }, { status: 500 });
  }
}

// Simpan harga 1 angkatan: { angkatan, harga: { [item_id]: angka | '' } } — '' / null = hapus pengecualian (ikut harga standar).
export async function PUT(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Session habis, silakan login ulang', sessionExpired: true });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa mengubah harga' }, { status: 403 });

  const { angkatan, harga } = await req.json();
  if (!Number.isInteger(angkatan) || angkatan < 2000 || angkatan > 2100) return NextResponse.json({ sukses: false, pesan: 'Angkatan gak valid' });
  if (!harga || typeof harga !== 'object') return NextResponse.json({ sukses: false, pesan: 'Data harga kosong' });
  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `Harga angkatan ${angkatan} disimpan (demo, gak tersimpan)` });

  const simpan = [], hapus = [];
  for (const [itemId, nilai] of Object.entries(harga)) {
    const id = Number(itemId);
    if (!Number.isInteger(id)) return NextResponse.json({ sukses: false, pesan: 'Item gak valid' });
    if (nilai === '' || nilai === null) { hapus.push(id); continue; }
    const target = Number(nilai);
    if (!Number.isFinite(target) || target < 0 || target > 1e9) return NextResponse.json({ sukses: false, pesan: `Harga item #${id} gak valid (0 - 1.000.000.000)` });
    simpan.push({ item_id: id, angkatan, target });
  }

  try {
    if (simpan.length) throwIfError(await db().from('harga_angkatan').upsert(simpan, { onConflict: 'item_id,angkatan' }));
    if (hapus.length) throwIfError(await db().from('harga_angkatan').delete().eq('angkatan', angkatan).in('item_id', hapus));
    await logAction(session.username, 'harga-angkatan', `ANGKATAN ${angkatan}`, '', `${simpan.length} diubah, ${hapus.length} ikut standar`, '', '');
    return NextResponse.json({ sukses: true, pesan: `Harga angkatan ${angkatan} disimpan (${simpan.length} item diubah, ${hapus.length} kembali ke harga standar)` });
  } catch (e) {
    console.error('PUT /api/harga-angkatan gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal simpan harga angkatan: ' + e.message });
  }
}
