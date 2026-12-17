import { db } from './db';

// Pembatas percobaan gagal (login, ganti password, halaman developer): maks 5 kali / 10 menit per identitas.
// Disimpan di tabel `lisensi` (key-value yang sudah ada, key `RL:<scope>:<id>`) supaya tetap berlaku antar instance
// serverless dan setelah cold start — versi lama cuma di memori satu instance, jadi gampang ter-reset.
// Kalau database error, jatuh ke memori instance ini (tetap membatasi, tidak jadi "boleh semua").
const MAKS = 5;
const JENDELA_MS = 10 * 60 * 1000;
const memori = new Map();

const kunci = (scope, id) => `RL:${scope}:${String(id).slice(0, 80)}`;

async function baca(k) {
  try {
    const { data, error } = await db().from('lisensi').select('value').eq('key', k).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? JSON.parse(data.value) : null;
  } catch {
    return memori.get(k) || null;
  }
}

export function buatLimiter(scope) {
  return {
    async terkunci(id) {
      const v = await baca(kunci(scope, id));
      return !!v && v.count >= MAKS && Date.now() - v.mulai < JENDELA_MS;
    },
    async catatGagal(id) {
      const k = kunci(scope, id);
      const prev = await baca(k);
      const now = Date.now();
      const baru = prev && now - prev.mulai < JENDELA_MS ? { count: prev.count + 1, mulai: prev.mulai } : { count: 1, mulai: now };
      memori.set(k, baru);
      try { await db().from('lisensi').upsert({ key: k, value: JSON.stringify(baru) }); } catch (e) { console.error('ratelimit simpan gagal:', e.message); }
    },
    async reset(id) {
      const k = kunci(scope, id);
      memori.delete(k);
      try { await db().from('lisensi').delete().eq('key', k); } catch { /* biarkan kedaluwarsa sendiri */ }
    },
  };
}
