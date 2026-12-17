'use client';
import { useEffect, useRef } from 'react';
import { Icon } from '@/lib/icons';

// Dialog konfirmasi dua fungsi: hapus/aksi berbahaya (tone 'danger', default) dan "cek dulu sebelum simpan"
// (tone 'primary' + `rows` rincian + `total`). Esc / klik luar = batal.
// confirmDialog = { title, message, onConfirm, confirmLabel?, cancelLabel?, tone?, rows?: [{label, value, sub?}], total?: {label, value} }
export function ConfirmDialog({ confirmDialog, setConfirmDialog }) {
  const confirmRef = useRef(null);
  const cancelRef = useRef(null);
  const tutup = () => setConfirmDialog(null);

  useEffect(() => {
    if (!confirmDialog) return;
    (confirmDialog.tone === 'primary' ? confirmRef : cancelRef).current?.focus(); // aksi berbahaya: fokus awal di "Batal"
    const onKey = (e) => { if (e.key === 'Escape') setConfirmDialog(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirmDialog]);

  if (!confirmDialog) return null;
  const { title, message, onConfirm, confirmLabel = 'Ya, Hapus', cancelLabel = 'Batal', tone = 'danger', rows, total } = confirmDialog;
  const primary = tone === 'primary';

  return (
    <div className="confirm-backdrop" onClick={tutup}>
      <div
        className="confirm-dialog" style={rows ? { maxWidth: 460, textAlign: 'left' } : undefined}
        role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={e => e.stopPropagation()}
      >
        <div className="confirm-icon" style={primary ? { background: 'rgb(var(--c-primary-fixed))', color: 'rgb(var(--c-primary-dark))' } : undefined}>
          <Icon name={primary ? 'check' : 'trash'} size={22} />
        </div>
        <h3 id="confirm-title" style={rows ? { textAlign: 'center' } : undefined}>{title}</h3>
        {message && <p style={rows ? { textAlign: 'center', marginBottom: 14 } : undefined}>{message}</p>}

        {rows && (
          <div className="mb-5">
            <ul className="m-0 max-h-[46vh] list-none overflow-y-auto rounded-xl border border-surface-container-high p-0">
              {rows.map((r, i) => (
                <li key={i} className="flex items-start justify-between gap-3 border-b border-surface-container-high px-3.5 py-2.5 text-[13px] last:border-b-0">
                  <div className="min-w-0">
                    <div className="font-semibold text-on-surface">{r.label}</div>
                    {r.sub && <div className="mt-0.5 text-[11.5px] leading-snug text-on-surface-variant">{r.sub}</div>}
                  </div>
                  <div className="flex-shrink-0 text-right font-semibold tabular-nums text-on-surface">{r.value}</div>
                </li>
              ))}
            </ul>
            {total && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-primary-fixed/40 px-3.5 py-3 text-sm font-bold text-primary-dark">
                <span>{total.label}</span><span className="tabular-nums">{total.value}</span>
              </div>
            )}
          </div>
        )}

        <div className="confirm-actions">
          <button ref={cancelRef} className="secondary" onClick={tutup}>{cancelLabel}</button>
          <button ref={confirmRef} className={primary ? '' : 'danger'} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
