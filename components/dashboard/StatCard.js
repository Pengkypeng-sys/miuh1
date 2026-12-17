import { Icon } from '@/lib/icons';

const TONES = {
  primary: 'bg-primary-fixed text-primary-dark',
  accent: 'bg-accent-container text-gold',
  danger: 'bg-error-container text-error',
  neutral: 'bg-surface-container text-on-surface-variant',
};

export function StatCard({ icon, label, value, hint, tone = 'primary' }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-surface-container-high bg-white p-4 shadow-sm">
      <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>
        <Icon name={icon} size={22} />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-on-surface-variant">{label}</div>
        <div className="truncate text-[22px] font-extrabold leading-tight tracking-tight text-on-surface" title={String(value)}>{value}</div>
        {hint && <div className="text-[11.5px] leading-snug text-on-surface-variant">{hint}</div>}
      </div>
    </div>
  );
}
