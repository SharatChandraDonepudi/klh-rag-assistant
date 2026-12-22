import { useEffect, useRef, useState } from "react";
import AnswerCard from "./components/AnswerCard";
import EvidenceDrawer from "./components/EvidenceDrawer";
import Navbar from "./components/Navbar";
import QueryComposer from "./components/QueryComposer";
import StatsStrip from "./components/StatsStrip";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8001";

const SAMPLE_QUERIES = [
  { tag: "Attendance", text: "What is the minimum attendance needed for course promotion and to write the semester-end exam?" },
  { tag: "Condonation", text: "I have 78% attendance because of a medical emergency. Can I write the semester-end exam, what must I do, and will I get attendance marks?" },
  { tag: "Evaluation", text: "In the College of Engineering, how are marks split between Semester-In and Semester-End evaluation, and what is needed to pass?" },
  { tag: "Grading", text: "Under absolute grading, what letter grade and grade point does 72% get? When can relative grading be used?" },
  { tag: "Distinction", text: "What are the conditions for First Class with Distinction, and does taking a supplementary exam affect it?" },
  { tag: "Betterment", text: "Who is eligible for a betterment exam, and how does it affect an Honors degree?" },
  { tag: "Credits", text: "What is the maximum number of credits I can register for in a regular semester and in the summer term?" },
  { tag: "Minor / Major", text: "What is the difference between a Minor degree and a Double Major in additional credits required?" },
  { tag: "Malpractice", text: "What are the penalties for copying from unauthorised material and for impersonation in an examination?" },
  { tag: "Branch Change", text: "Can I change my branch? Who is eligible, and from which semester does the change take effect?" },
];

const OUT_OF_SCOPE = [
  "What is the annual hostel fee for AC rooms at KLH?",
  "What is the scholarship cutoff percentage?",
];

export default function App() {
  const [question, setQuestion] = useState("");
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [batchProgress, setBatchProgress] = useState(null);
  const [activeDrawer, setActiveDrawer] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [filterMode, setFilterMode] = useState("all");
  const [stats, setStats] = useState({ total_chunks: 0, text_chunks: 0, table_chunks: 0, online: false });
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/stats`)
      .then((r) => r.json())
      .then((d) => active && setStats({ ...d, online: true }))
      .catch(() => active && setStats((s) => ({ ...s, online: false })));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") setActiveDrawer(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function askOne(q) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    const t0 = performance.now();
    try {
      const res = await fetch(`${API_BASE}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, top_k: 5 }),
      });
      const data = await res.json();
      setEntries((prev) => [
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, question: trimmed, latencyMs: Math.round(performance.now() - t0), ...data },
        ...prev,
      ]);
    } catch (err) {
      setEntries((prev) => [
        {
          id: `${Date.now()}`,
          question: trimmed,
          latencyMs: Math.round(performance.now() - t0),
          answer: `Backend unreachable at ${API_BASE}: ${err.message}`,
          grounded: false,
          citations: [],
          passages: [],
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function runAll10() {
    setEntries([]);
    setFilterMode("all");
    for (let i = 0; i < SAMPLE_QUERIES.length; i++) {
      setBatchProgress({ current: i + 1, total: SAMPLE_QUERIES.length });
      await askOne(SAMPLE_QUERIES[i].text);
    }
    setBatchProgress(null);
  }

  function copyAnswer(entry) {
    navigator.clipboard?.writeText(entry.answer || "");
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  const groundedCount = entries.filter((e) => e.grounded).length;
  const visibleEntries = entries.filter((e) =>
    filterMode === "grounded" ? e.grounded : filterMode === "refused" ? !e.grounded : true
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-slate-50 text-slate-900">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="bg-grid-pattern absolute inset-0 opacity-60" />
        <div className="animate-orb absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="animate-orb-slow absolute -right-24 top-20 h-96 w-96 rounded-full bg-sky-200/35 blur-3xl" />
      </div>

      <Navbar
        stats={stats}
        loading={loading}
        batchProgress={batchProgress}
        onRunAll={runAll10}
        onClear={() => {
          setEntries([]);
          setActiveDrawer(null);
        }}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        <StatsStrip stats={stats} entries={entries} />

        <QueryComposer
          inputRef={inputRef}
          question={question}
          setQuestion={setQuestion}
          onSubmit={askOne}
          onQuickAsk={(q) => {
            setQuestion(q);
            askOne(q);
          }}
          samples={SAMPLE_QUERIES}
          outOfScope={OUT_OF_SCOPE}
          loading={loading}
        />

        {entries.length > 0 && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            {[
              { id: "all", label: `All (${entries.length})` },
              { id: "grounded", label: `Grounded (${groundedCount})` },
              { id: "refused", label: `Refused (${entries.length - groundedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  filterMode === tab.id ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="animate-fade-up space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="skeleton-line h-4 w-2/5 rounded-md" />
            <div className="skeleton-line h-3 w-full rounded" />
            <div className="skeleton-line h-3 w-4/5 rounded" />
          </div>
        )}

        <div className="space-y-4">
          {visibleEntries.map((entry, idx) => (
            <AnswerCard
              key={entry.id}
              entry={entry}
              index={idx}
              copied={copiedId === entry.id}
              onCopy={copyAnswer}
              onInspect={setActiveDrawer}
            />
          ))}
        </div>
      </main>

      <EvidenceDrawer entry={activeDrawer} onClose={() => setActiveDrawer(null)} />
    </div>
  );
}