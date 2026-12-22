export default function QueryComposer({
  inputRef,
  question,
  setQuestion,
  onSubmit,
  onQuickAsk,
  samples,
  outOfScope,
  loading,
}) {
  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-sm shadow-slate-200/60 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Query <span className="text-indigo-600">KLH_Document.pdf</span>
          </h2>
          <p className="text-xs text-slate-500">
            Direct rule lookup with section/page citations and automatic out-of-scope refusal.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
          FastAPI · Grounded Retrieval
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(question);
        }}
        className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-2 transition focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-100 sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5 pl-2.5">
          <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about attendance, grading, condonation, credits, branch change…"
            className="w-full bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline-block">
            Ctrl K
          </kbd>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? "Searching…" : "Ask Rules"}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {samples.map((item, i) => (
          <button
            key={item.tag}
            type="button"
            onClick={() => onQuickAsk(item.text)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <span className="mr-1 text-slate-400">{i + 1}.</span>
            {item.tag}
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-slate-200" />
        {outOfScope.map((q, i) => (
          <button
            key={q}
            type="button"
            onClick={() => onQuickAsk(q)}
            className="rounded-full border border-amber-200 bg-amber-50/90 px-3 py-1 text-[11px] font-medium text-amber-800 transition hover:-translate-y-0.5 hover:bg-amber-100"
          >
            Refusal: {i === 0 ? "Hostel Fee" : "Scholarship"}
          </button>
        ))}
      </div>
    </section>
  );
}