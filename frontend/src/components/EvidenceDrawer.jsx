export default function EvidenceDrawer({ entry, onClose }) {
  if (!entry) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="animate-fade-in absolute inset-0 bg-slate-900/25 backdrop-blur-[2px]"
      />
      <aside className="animate-slide-right relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              Retrieved Evidence ({entry.passages?.length || 0})
            </p>
            <h4 className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900">
              {entry.question}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {(entry.passages || []).map((p, idx) => {
            const score = Number(p.score) || 0;
            const barPct = Math.min(Math.max(score * 220, 8), 100);
            return (
              <div
                key={p.id || idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {p.section} · p. {p.page}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-500 ring-1 ring-slate-200">
                      {p.chunk_type}
                    </span>
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                      {score.toFixed(3)}
                    </span>
                  </div>
                </div>
                <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                    style={{ width: `${barPct}%` }}
                  />
                </div>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-600">
                  {p.text}
                </pre>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}