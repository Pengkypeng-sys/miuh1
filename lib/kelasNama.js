import { SPP_TARGET_PER_KELAS } from './format';

// Nama kelas: "KELAS 1" (baku) atau dengan rombel "KELAS 1-A", "KELAS 1-B", dst.
// Helper murni (tanpa database) — aman dipakai di server maupun client.
const POLA = /^KELAS ([1-6])(?:[- ]?([A-Z0-9]{1,3}))?$/;

// "KELAS 1-A" -> { tingkat: 1, rombel: 'A' }; "KELAS 1" -> { tingkat: 1, rombel: '' }; selain itu null
export function parseKelas(nama) {
  const m = POLA.exec(nama || '');
  return m ? { tingkat: Number(m[1]), rombel: m[2] || '' } : null;
}

export const namaKelas = (tingkat, rombel = '') => `KELAS ${tingkat}${rombel ? `-${rombel}` : ''}`;

// "KELAS 1-A" -> "KELAS 1" (nama baku tingkatnya); nama yang gak dikenal dibalikin apa adanya
export function kelasBaku(nama) {
  const p = parseKelas(nama);
  return p ? namaKelas(p.tingkat) : nama;
}

// Urutan tampil: per tingkat, rombel kosong dulu lalu A, B, C...; nama aneh di paling akhir
export function urutKelas(a, b) {
  const pa = parseKelas(a), pb = parseKelas(b);
  if (pa && pb) return pa.tingkat - pb.tingkat || pa.rombel.localeCompare(pb.rombel);
  if (pa || pb) return pa ? -1 : 1;
  return a.localeCompare(b);
}

// Kenaikan kelas: rombel ikut dipertahankan (KELAS 1-A -> KELAS 2-A), tingkat 6 -> ALUMNI, nama aneh -> null (gak ikut naik)
export function kelasBerikut(nama) {
  const p = parseKelas(nama);
  if (!p) return null;
  return p.tingkat === 6 ? 'ALUMNI' : namaKelas(p.tingkat + 1, p.rombel);
}

// Angkatan = tahun ajaran (mulai Juli) saat siswa itu duduk di kelas 1. Siswa baru di KELAS 3 pada tahun ajaran 2026/2027
// berangkatan 2024. Bulan Jan-Jun masih tahun ajaran yang mulai tahun sebelumnya. Nama kelas aneh dianggap tingkat 1.
// Angkatan baru ikut "tercipta" sendiri begitu ada siswa dengan angkatan itu — gak ada daftar angkatan yang harus diisi manual.
export function angkatanUntuk(kelas, tahun, bulan) {
  const tahunAjaran = bulan >= 7 ? tahun : tahun - 1;
  return tahunAjaran - ((parseKelas(kelas)?.tingkat ?? 1) - 1);
}
// Rencana kenaikan: pasangan { src, dst } dari tingkat TERTINGGI ke terendah (tujuan sudah kosong waktu dipakai).
// Kelas dengan nama yang gak dikenal gak ikut naik.
export const rencanaKenaikan = (kelasList) =>
  kelasList.filter(k => kelasBerikut(k)).sort((a, b) => urutKelas(b, a)).map(src => ({ src, dst: kelasBerikut(src) }));


// Item yang cuma buat kelas tertentu (kelas_scope): scope "KELAS 1" otomatis berlaku juga buat KELAS 1-A, 1-B, dst.
export const itemBerlaku = (item, kelas) => !item.kelas_scope || item.kelas_scope.includes(kelas) || item.kelas_scope.includes(kelasBaku(kelas));

// Target SPP 1 kelas: nilai kelas itu sendiri -> nilai tingkatnya (KELAS 1) -> default kode. `byKelas` = { kelas: target }.
export function targetSppDari(byKelas, kelas) {
  const baku = kelasBaku(kelas);
  return byKelas[kelas] ?? byKelas[baku] ?? SPP_TARGET_PER_KELAS[baku] ?? 0;
}

const ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
// "KELAS 1-A" -> "I-A", "KELAS 3" -> "III"; nama aneh apa adanya (dipakai Laporan Bulanan)
export function labelRomawi(kelas) {
  const p = parseKelas(kelas);
  return p ? `${ROMAWI[p.tingkat]}${p.rombel ? `-${p.rombel}` : ''}` : kelas;
}
