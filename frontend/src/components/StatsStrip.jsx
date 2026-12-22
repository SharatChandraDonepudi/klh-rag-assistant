export default function StatsStrip({ stats, entries }) {
  const grounded = entries.filter((e) => e.grounded).length;
  const latencies = entries.map((e) => e.latencyMs).filter((n) => typeof n === "number");
  const avgMs = latencies.length
    ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
    : null;

  const cards = [
    {
      label: "Indexed Chunks",
      value: stats.online ? stats.total_chunks : "—",
      sub: stats.online ? `${stats.text_chunks} text · ${stats.table_chunks} tables` : "Backend offline",
      accent: "from-indigo-500/10 to-transparent border-indigo-200/70",
    },
    {
      label: "Queries Run",
      value: entries.length,
      sub: `${grounded} grounded · ${entries.length - grounded} refused`,
      accent: "from-sky-500/10 to-transparent border-sky-200/70",
    },
    {
      label: "Grounding Rate",
      value: entries.length ? `${Math.round((grounded / entries.length) * 100)}%` : "—",
      sub: "Zero-hallucination guardrail",
      accent: "from-emerald-500/10 to-transparent border-emerald-200/70",
    },
    {
      label: "Avg Latency",
      value: avgMs !== null ? `${avgMs} ms` : "—",
      sub: "TF-IDF + cosine retrieval",
      accent: "from-violet-500/10 to-transparent border-violet-200/70",
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c, i) => (
        <div
          key={c.label}
          style={{ animationDelay: `${i * 55}ms` }}
          className={`animate-fade-up rounded-2xl border bg-gradient-to-br ${c.accent} bg-white/90 p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {c.label}
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{c.value}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{c.sub}</p>
        </div>
      ))}
    </section>
  );
}