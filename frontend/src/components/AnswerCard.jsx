function AnswerBody({ text }) {
  const blocks = (text || "").split("\n\n").filter(Boolean);
  return (
    <div className="space-y-3.5 text-[14px] leading-relaxed text-slate-700">
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter(Boolean);
        const isTable = lines.filter((l) => l.trim().startsWith("|")).length >= 2;

        if (isTable) {
          const heading = !lines[0].trim().startsWith("|") ? lines[0] : null;
          const tableLines = lines.filter((l) => l.trim().startsWith("|"));
          const parseRow = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
          const headers = parseRow(tableLines[0] || "");
          const bodyRows = tableLines.slice(2).map(parseRow);

          return (
            <div key={i} className="space-y-1.5">
              {heading && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {heading.replace(/\*\*/g, "")}
                </p>
              )}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      {headers.map((h, hi) => (
                        <th key={hi} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bodyRows.map((r, ri) => (
                      <tr key={ri} className="transition-colors hover:bg-indigo-50/40">
                        {r.map((cell, ci) => (
                          <td key={ci} className="px-3.5 py-2.5 text-slate-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        return (
          <div key={i} className="space-y-2">
            {lines.map((line, li) => {
              const clean = line.replace(/^- /, "");
              const parts = clean.split(/(\*\*.*?\*\*)/g);
              return (
                <p
                  key={li}
                  className="rounded-r-lg border-l-2 border-indigo-400/70 bg-slate-50/75 py-2 pl-3.5 pr-3"
                >
                  {parts.map((p, pi) =>
                    p.startsWith("**") && p.endsWith("**") ? (
                      <strong key={pi} className="font-semibold text-slate-900">
                        {p.slice(2, -2)}
                      </strong>
                    ) : (
                      <span key={pi}>{p}</span>
                    )
                  )}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function AnswerCard({ entry, index, copied, onCopy, onInspect }) {
  return (
    <article
      style={{ animationDelay: `${Math.min(index * 45, 270)}ms` }}
      className={`animate-fade-up rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md ${
        entry.grounded
          ? "border-slate-200/90 hover:border-indigo-200"
          : "border-amber-200 bg-amber-50/50"
      }`}
    >
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-3">
        <h3 className="flex-1 text-[15px] font-semibold leading-snug text-slate-900">
          {entry.question}
        </h3>
        <div className="flex shrink-0 items-center gap-2">
          {typeof entry.latencyMs === "number" && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
              {entry.latencyMs} ms
            </span>
          )}
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
              entry.grounded
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-amber-100 text-amber-800 ring-amber-300"
            }`}
          >
            {entry.grounded ? "Grounded" : "Refused"}
          </span>
          <button
            type="button"
            onClick={() => onCopy(entry)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 active:scale-95"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {entry.grounded ? (
        <AnswerBody text={entry.answer} />
      ) : (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200/80 bg-white/85 px-3.5 py-3 text-sm font-medium text-amber-900">
          <svg className="h-4 w-4 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4m0 4h.01" />
          </svg>
          {entry.answer}
        </div>
      )}

      {entry.grounded && entry.citations?.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
          {entry.citations.map((c, ci) => (
            <span
              key={`${c.section}-${c.page}-${ci}`}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium ring-1 ${
                c.chunk_type === "table"
                  ? "bg-indigo-50/70 text-indigo-700 ring-indigo-200/80"
                  : "bg-slate-100/80 text-slate-700 ring-slate-200/80"
              }`}
            >
              <span>{c.section}</span>
              <span className="text-slate-400">·</span>
              <span className="font-semibold">p. {c.page}</span>
            </span>
          ))}
          {entry.passages?.length > 0 && (
            <button
              type="button"
              onClick={() => onInspect(entry)}
              className="ml-auto inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 active:scale-[0.98]"
            >
              Inspect Sources ({entry.passages.length})
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </button>
          )}
        </div>
      )}
    </article>
  );
}