'use client';

// fetch yang TIDAK PERNAH melempar dan balasannya selalu bisa di-.json() jadi objek:
//   - jaringan putus / server error / balasan bukan JSON -> { sukses: false, pesan: '...' }
//   - 401 (sesi habis) -> { sukses: false, sessionExpired: true } + event 'sesi-habis' (page.js: logout + pesan)
// Jadi `await apiFetch(...).then(r => r.json())` aman dipakai tanpa try/catch: tombol loading selalu kembali normal.
// Kegagalan saat membaca data (GET) juga memicu event 'api-error' supaya page.js bisa menampilkan banner.
const balasan = (data, res) => ({ ok: !!res?.ok && data?.sukses !== false, status: res?.status ?? 0, json: async () => data });

export async function apiFetch(url, opts) {
  const metode = String(opts?.method || 'GET').toUpperCase();
  const gagal = (data, status) => {
    if (metode === 'GET' && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('api-error', { detail: { pesan: data.pesan, status } }));
    return balasan(data, { ok: false, status });
  };

  let res;
  try {
    res = await fetch(url, opts);
  } catch {
    return gagal({ sukses: false, jaringan: true, pesan: 'Koneksi ke server gagal. Periksa internet lalu coba lagi.' }, 0);
  }

  let data = null;
  try { data = await res.json(); } catch { /* bukan JSON */ }

  if (res.status === 401) {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('sesi-habis'));
    return balasan({ sukses: false, sessionExpired: true, pesan: 'Session habis, silakan login ulang' }, res);
  }
  if (data === null) return gagal({ sukses: false, pesan: `Server membalas error (${res.status}). Coba lagi sebentar lagi.` }, res.status);
  if (!res.ok && metode === 'GET') return gagal(typeof data === 'object' && !Array.isArray(data) ? { sukses: false, ...data } : { sukses: false, pesan: `Server membalas error (${res.status})` }, res.status);
  return balasan(data, res);
}
