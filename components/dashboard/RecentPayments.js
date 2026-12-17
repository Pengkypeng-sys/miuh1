import { Card } from './Card';
import { initials, rp } from '@/lib/format';

const BATAS = 8;

// Pembayaran terbaru dari log aktivitas (setoran, koreksi naik).
export function RecentPayments({ daftar, cari }) {
  const hasil = daftar.slice(0, BATAS);
  return (
    <Card title="Pembayaran Terbaru" desc={cari ? `${daftar.length} transaksi cocok dengan "${cari}"` : 'Setoran terakhir yang tercatat'}>
      {hasil.length === 0 ? (
        <div className="py-6 text-center text-[13px] text-on-surface-variant">{cari ? 'Tidak ada transaksi yang cocok.' : 'Belum ada pembayaran tercatat.'}</div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {hasil.map((t, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-accent-container text-xs font-bold text-gold">{initials(t.siswa)}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-on-surface">{t.siswa}</div>
                <div className="text-[11.5px] leading-snug text-on-surface-variant">{t.item} · {t.kelas} · {t.tanggal} {t.jam.slice(0, 5)}</div>
              </div>
              <span className="flex-shrink-0 text-[13px] font-bold tabular-nums text-primary-dark">+{rp(t.nominal)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
