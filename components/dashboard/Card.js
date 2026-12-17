// Pembungkus panel dashboard: judul + deskripsi + slot aksi opsional.
export function Card({ title, desc, action, className = '', children }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-surface-container-high bg-white p-5 shadow-sm ${className}`}>
      <header className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-left text-[15px] font-bold tracking-tight text-on-surface">{title}</h2>
          {desc && <p className="m-0 mt-0.5 text-xs text-on-surface-variant">{desc}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
