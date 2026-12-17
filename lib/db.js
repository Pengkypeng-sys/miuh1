import { createClient } from '@supabase/supabase-js';
import { parseKelas, kelasBaku, urutKelas, targetSppDari, rencanaKenaikan } from './kelasNama';

// Service role key — server-side doang, jangan pernah ke-expose ke client.
// RLS dimatiin di semua tabel (lihat supabase-schema.sql), akses cuma lewat sini.
let client = null;
export function db() {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
      // ponytail: Next.js nge-cache fetch() secara default (Data Cache) — tanpa ini,
      // query lama ke-cache permanen dan gak pernah lihat data baru walau row berubah.
      global: { fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }) },
    });
  }
  return client;
}

// Lempar Error kalau query Supabase gagal — biar konsisten ketangkep try/catch di tiap route,
// bukan silently return data:null yang gampang kelewat dicek.
export function throwIfError({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

export const KELAS_LIST = ['KELAS 1', 'KELAS 2', 'KELAS 3', 'KELAS 4', 'KELAS 5', 'KELAS 6'];

// KELAS_LIST = 6 kelas baku tanpa rombel. Kelas bernama buatan admin (misal "KELAS 1-A") disimpen di tabel
// kelas_tambahan (lihat supabase-kelas.sql). Kalau tabelnya belum dibuat, jatuh ke 6 kelas baku biar app gak mati.
// Kelas baku yang udah kosong disembunyiin kalau tingkatnya sudah punya rombel (KELAS 1 kosong + ada 1-A/1-B).
export async function daftarKelas() {
  const { data, error } = await db().from('kelas_tambahan').select('nama');
  if (error) { console.error('Gagal ambil kelas_tambahan (mungkin tabel belum dibuat):', error.message); return KELAS_LIST; }
  let semua = [...KELAS_LIST, ...data.map(r => r.nama)];
  const tingkatBerombel = new Set(data.map(r => parseKelas(r.nama)).filter(p => p?.rombel).map(p => p.tingkat));
  if (tingkatBerombel.size) {
    const terisi = new Set((await fetchAllRows('siswa', 'kelas')).map(s => s.kelas));
    semua = semua.filter(k => !(KELAS_LIST.includes(k) && !terisi.has(k) && tingkatBerombel.has(parseKelas(k).tingkat)));
  }
  return semua.sort(urutKelas);
}

export async function kelasValid(kelas) {
  return KELAS_LIST.includes(kelas) || (await daftarKelas()).includes(kelas);
}

// Ambil SEMUA baris 1 tabel, nembus batas "Max Rows" 1000 punya Supabase project (batas itu di
// server, gak bisa ditembus cuma pake .limit() client) — loop per 1000 baris pake .range().
// `buildQuery` opsional buat nambahin .eq()/.in() dll sebelum di-range.
export async function fetchAllRows(table, selectCols, buildQuery) {
  const hasil = [];
  let from = 0;
  const PAGE = 1000;
  while (true) {
    let q = db().from(table).select(selectCols);
    if (buildQuery) q = buildQuery(q);
    const rows = throwIfError(await q.range(from, from + PAGE - 1));
    hasil.push(...rows);
    if (rows.length < PAGE) break;
    from += PAGE;
  }
  return hasil;
}

export const fetchAllLogAktivitas = (selectCols) => fetchAllRows('log_aktivitas', selectCols);

// Cari id baris siswa by nama+kelas — dipakai di semua route pembayaran (payment, pindah, row),
// sebelumnya disalin persis di 3 tempat.
export async function findSiswaId(kelas, siswa) {
  const row = throwIfError(await db().from('siswa').select('id').eq('kelas', kelas).eq('nama', siswa).maybeSingle());
  return row?.id ?? null;
}

// Target SPP 1 kelas — diedit admin di Jenis Pembayaran (tabel spp_target). Kelas berombel (KELAS 1-A) yang
// belum punya row sendiri ikut target tingkatnya (KELAS 1), lalu default kode. Dipakai di spp-bulanan & kelas-detail.
export async function targetSppKelas(kelas) {
  const rows = throwIfError(await db().from('spp_target').select('kelas, target').in('kelas', [kelas, kelasBaku(kelas)]));
  return targetSppDari(Object.fromEntries(rows.map(r => [r.kelas, Number(r.target) || 0])), kelas);
}

// Kenaikan kelas tahunan: KELAS 1->2->...->6->ALUMNI, rombel ikut (KELAS 1-A -> KELAS 2-A). Data pembayaran
// ikut otomatis (foreign key siswa_id). Kelas tujuan yang belum ada dibuat otomatis (kelas_tambahan).
// Proses dari tingkat TERTINGGI ke terendah biar gak ada siswa yang kepindah dobel dalam 1 run.
export async function naikkanKelas() {
  const ringkasan = [];

  // Snapshot jumlah siswa per kelas SEBELUM dipindah — buat grafik trend jumlah siswa antar tahun ajaran.
  // upsert by tahun: kalau kenaikan kelas kejalanin ulang di tahun yang sama, snapshot ke-timpa bukan dobel.
  const semuaKelas = await daftarKelas();
  const perKelasSebelum = Object.fromEntries(semuaKelas.map(k => [k, 0]));
  (await fetchAllRows('siswa', 'kelas')).forEach(s => { if (s.kelas in perKelasSebelum) perKelasSebelum[s.kelas]++; });
  const tahun = new Date().getFullYear();
  const totalSiswa = Object.values(perKelasSebelum).reduce((s, v) => s + v, 0);
  await db().from('riwayat_siswa').upsert({ tahun, per_kelas: perKelasSebelum, total_siswa: totalSiswa }, { onConflict: 'tahun' });

  for (const { src, dst } of rencanaKenaikan(semuaKelas)) {
    if (!perKelasSebelum[src]) { ringkasan.push(`${src}: kosong, gak ada yang dipindah`); continue; }
    if (dst !== 'ALUMNI' && !KELAS_LIST.includes(dst) && !semuaKelas.includes(dst)) {
      const { error: errBuat } = await db().from('kelas_tambahan').insert({ nama: dst });
      if (errBuat && errBuat.code !== '23505') throw new Error(`Gagal buat kelas tujuan ${dst}: ${errBuat.message}`);
      semuaKelas.push(dst);
    }
    const { data, error } = await db().from('siswa').update({ kelas: dst }).eq('kelas', src).select('id');
    if (error) throw new Error(error.message);
    ringkasan.push(`${src} -> ${dst}: ${data.length} siswa dipindah`);
  }
  return ringkasan;
}
