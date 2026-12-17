import { Card } from './Card';
import { initials, rp } from '@/lib/format';

const BATAS = 8;

// Siswa dengan tunggakan terbesar. `cari` memfilter seluruh daftar siswa menunggak (bukan cuma 8 teratas).
export function TopArrears({ daftar, cari }) {
  const hasil = daftar.slice(0, BATAS);
  const puncak = hasil[0]?.tunggakan || 1;
  return (
    <Card title="Tunggakan Terbesar" desc={cari ? `${daftar.length} siswa cocok dengan "${cari}"` : `${BATAS} siswa dengan tunggakan tertinggi`}>
      {hasil.length === 0 ? (
        <div className="py-6 text-center text-[13px] text-on-surface-variant">{cari ? 'Tidak ada siswa yang cocok.' : 'Tidak ada tunggakan.'}</div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {hasil.map(s => (
            <li key={`${s.kelas}-${s.siswa}`} className="flex items-center gap-3" title={s.item}>
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary-fixed text-xs font-bold text-primary-dark">{initials(s.siswa)}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] font-semibold text-on-surface">{s.siswa}</span>
                  <span className="flex-shrink-0 text-[13px] font-bold tabular-nums text-error">{rp(s.tunggakan)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(s.tunggakan / puncak) * 100}%` }} />
                  </div>
                  <span className="flex-shrink-0 text-[11px] text-on-surface-variant">{s.kelas}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
