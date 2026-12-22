export default function Navbar({ stats, loading, batchProgress, onRunAll, onClear }) {
  const pct = batchProgress
    ? Math.round((batchProgress.current / batchProgress.total) * 100)
    : 0;

  return (
    <header className="glass-surface sticky top-0 z-30 border-b border-slate-200/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 text-xs font-extrabold tracking-tight text-white shadow-md shadow-indigo-200">
            KLH
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                Academic Rules Assistant
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                  stats.online
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-rose-50 text-rose-700 ring-rose-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    stats.online ? "animate-pulse-dot bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                {stats.online ? `${stats.total_chunks} chunks` : "Offline"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              GENesis AI 1.0 · Strict Grounded RAG · KLH_Document.pdf
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRunAll}
            disabled={loading || !!batchProgress}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-200 transition hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 3l14 9-14 9V3z" />
            </svg>
            {batchProgress ? `Running ${batchProgress.current}/${batchProgress.total}` : "Run All 10"}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.97]"
          >
            Clear
          </button>
        </div>
      </div>

      {batchProgress && (
        <div className="h-1 w-full bg-slate-200/70">
          <div
            className="h-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </header>
  );
}