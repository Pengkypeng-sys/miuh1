import { Card } from './Card';

const R = 52;
const KELILING = 2 * Math.PI * R;

// Donut status siswa: lunas / menunggak (+ belum ada tagihan kalau ada). Dua segmen digambar sebagai
// lingkaran stroke-dasharray yang digeser berurutan.
export function StatusDonut({ lunas, menunggak, tanpaTagihan }) {
  const total = lunas + menunggak + tanpaTagihan;
  const segmen = [
    { label: 'Lunas', nilai: lunas, warna: 'rgb(var(--c-primary))', dot: 'bg-primary' },
    { label: 'Belum lunas', nilai: menunggak, warna: 'rgb(var(--c-accent))', dot: 'bg-accent' },
    { label: 'Belum ada tagihan', nilai: tanpaTagihan, warna: 'rgb(var(--c-outline-variant))', dot: 'bg-outline-variant' },
  ].filter(s => s.nilai > 0);
  const persenLunas = total ? Math.round((lunas / total) * 100) : 0;
  let geser = 0;

  return (
    <Card title="Status Pembayaran Siswa" desc="Lunas = tidak ada tunggakan item wajib">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-40 w-40 flex-shrink-0">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label={`${persenLunas}% siswa lunas`}>
            <circle cx="70" cy="70" r={R} fill="none" stroke="rgb(var(--c-surface-container))" strokeWidth="18" />
            {segmen.map(s => {
              const panjang = (s.nilai / total) * KELILING;
              const el = (
                <circle
                  key={s.label} cx="70" cy="70" r={R} fill="none" stroke={s.warna} strokeWidth="18"
                  strokeDasharray={`${panjang} ${KELILING - panjang}`} strokeDashoffset={-geser}
                />
              );
              geser += panjang;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold leading-none text-on-surface">{persenLunas}%</span>
            <span className="mt-1 text-[11px] text-on-surface-variant">lunas</span>
          </div>
        </div>
        <ul className="m-0 flex w-full max-w-[260px] list-none flex-col gap-2 p-0 text-[13px]">
          {segmen.map(s => (
            <li key={s.label} className="flex items-center gap-2 whitespace-nowrap">
              <i className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
              <span className="text-on-surface-variant">{s.label}</span>
              <b className="ml-auto pl-3 text-on-surface">{s.nilai} siswa</b>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
