'use client';

// Jaring pengaman terakhir: kalau ada komponen yang crash saat render, tampilkan ini — bukan layar putih kosong.
export default function Error({ error, reset }) {
  return (
    <div className="login-shell">
      <div className="card" style={{ textAlign: 'center' }}>
        <h2>Terjadi kesalahan</h2>
        <p className="subtitle">Halaman gagal ditampilkan. Data kamu aman — coba muat ulang. Kalau terus terjadi, hubungi admin.</p>
        <p className="hint-text" style={{ wordBreak: 'break-word' }}>{error?.message}</p>
        <button onClick={() => reset()}>Coba lagi</button>
        <button className="secondary" style={{ marginTop: 10 }} onClick={() => window.location.reload()}>Muat ulang halaman</button>
      </div>
    </div>
  );
}
