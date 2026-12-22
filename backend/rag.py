import json
import os
import re
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT_DIR = Path(__file__).resolve().parent.parent
CHUNKS_PATH = ROOT_DIR / "artifacts" / "chunks.json"
REFUSAL_MSG = "This information is not available in KLH_Document.pdf."

STOPWORDS = {
    "the", "is", "are", "was", "were", "a", "an", "and", "or", "for", "of",
    "to", "in", "on", "at", "by", "with", "from", "what", "when", "who",
    "how", "can", "does", "do", "must", "will", "be", "i", "my", "me", "it",
}

NUMERIC_HINTS = (
    "grade", "grading", "percentage", "%", "mark", "credit", "attendance",
    "cgpa", "point", "distinction", "split", "minimum", "maximum", "penalty",
    "impersonation", "betterment", "supplementary", "minor", "double major",
)


def tokenize(text: str) -> set:
    tokens = re.findall(r"[a-z0-9%]+", (text or "").lower())
    return {t for t in tokens if t not in STOPWORDS and len(t) > 1}


def jaccard(a: str, b: str) -> float:
    ta, tb = tokenize(a), tokenize(b)
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / max(len(ta | tb), 1)


def polish_snippet(text: str) -> str:
    text = re.sub(r"[•·▪■]+", " ", text)
    text = re.sub(r"\.{3,}", "…", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


class RAGEngine:
    def __init__(self, chunks_path: Path = CHUNKS_PATH):
        self.chunks_path = chunks_path
        self.min_score = float(os.getenv("MIN_SCORE", "0.04"))
        self.chunks: List[Dict] = []
        self.vectorizer: TfidfVectorizer | None = None
        self.matrix = None
        self._load_and_index()

    def _load_and_index(self) -> None:
        if not self.chunks_path.exists():
            self.chunks = []
            return
        with open(self.chunks_path, "r", encoding="utf-8") as f:
            self.chunks = json.load(f)
        if not self.chunks:
            return
        corpus = [
            f"{c.get('section', '')} {c.get('text', '')}"
            for c in self.chunks
        ]
        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            sublinear_tf=True,
            stop_words="english",
            min_df=1,
        )
        self.matrix = self.vectorizer.fit_transform(corpus)

    def stats(self) -> Dict:
        return {
            "total_chunks": len(self.chunks),
            "text_chunks": sum(1 for c in self.chunks if c.get("chunk_type") == "text"),
            "table_chunks": sum(1 for c in self.chunks if c.get("chunk_type") == "table"),
        }

    def retrieve(self, query: str, top_k: int = 5) -> List[Tuple[Dict, float]]:
        if not self.chunks or self.vectorizer is None or self.matrix is None:
            return []

        q_vec = self.vectorizer.transform([query])
        scores = cosine_similarity(q_vec, self.matrix).flatten()

        q_low = query.lower()
        boost_tables = any(h in q_low for h in NUMERIC_HINTS) or bool(re.search(r"\d+", q_low))
        if boost_tables:
            for i, c in enumerate(self.chunks):
                if c.get("chunk_type") == "table" and scores[i] > 0:
                    scores[i] *= 1.25

        order = np.argsort(scores)[::-1]
        picked: List[Tuple[Dict, float]] = []

        for idx in order:
            score = float(scores[idx])
            if score < self.min_score:
                continue
            cand = self.chunks[int(idx)]
            if any(
                prev["page"] == cand["page"] and jaccard(prev["text"], cand["text"]) > 0.72
                for prev, _ in picked
            ):
                continue
            picked.append((cand, round(score, 4)))
            if len(picked) >= top_k:
                break

        return picked

    def _extract_sentences(self, query: str, chunk: Dict, max_items: int = 3) -> str:
        text = chunk.get("text", "").strip()
        if chunk.get("chunk_type") == "table":
            rows = [r.strip() for r in text.splitlines() if r.strip().startswith("|")]
            q_toks = tokenize(query)
            header = rows[:2]
            body = rows[2:]
            scored = sorted(
                body,
                key=lambda r: len(q_toks & tokenize(r)),
                reverse=True,
            )
            chosen = header + scored[:3]
            return "\n".join(chosen) if chosen else polish_snippet(text)[:400]

        q_toks = tokenize(query)
        sents = re.split(r"(?<=[.?!])\s+", polish_snippet(text))
        scored = []
        for i, s in enumerate(sents):
            if len(s) < 18:
                continue
            overlap = len(q_toks & tokenize(s))
            bonus = 0.75 if re.search(r"\d+%|\bcgpa\b|\bsem\b|\bcredit", s.lower()) else 0.0
            scored.append((overlap + bonus, i, s))
        scored.sort(key=lambda x: (-x[0], x[1]))
        top = sorted(scored[:max_items], key=lambda x: x[1])
        if not top:
            return polish_snippet(text)[:320]
        return " ".join(x[2] for x in top)

    def _synthesize(self, query: str, results: List[Tuple[Dict, float]]) -> str:
        lines = []
        for chunk, _ in results[:3]:
            sec = polish_snippet(chunk.get("section", "Academic Regulations"))
            page = chunk.get("page", "?")
            body = self._extract_sentences(query, chunk)
            if chunk.get("chunk_type") == "table" and "\n|" in body:
                lines.append(f"**{sec} (p. {page})**\n{body}")
            else:
                lines.append(f"- **{sec} (p. {page}):** {body}")
        return "\n".join(lines)

    def ask(self, question: str, top_k: int = 5) -> Dict:
        q = (question or "").strip()
        if not q:
            return {"answer": REFUSAL_MSG, "grounded": False, "citations": [], "passages": []}

        results = self.retrieve(q, top_k=top_k)
        if not results:
            return {"answer": REFUSAL_MSG, "grounded": False, "citations": [], "passages": []}

        seen = set()
        citations = []
        passages = []
        for chunk, score in results:
            sec = polish_snippet(chunk.get("section", "Academic Regulations"))
            key = (sec, chunk["page"], chunk["chunk_type"])
            if key not in seen:
                seen.add(key)
                citations.append(
                    {
                        "section": sec,
                        "page": chunk["page"],
                        "chunk_type": chunk["chunk_type"],
                    }
                )
            passages.append(
                {
                    "id": chunk["id"],
                    "page": chunk["page"],
                    "section": sec,
                    "chunk_type": chunk["chunk_type"],
                    "score": score,
                    "text": chunk["text"],
                }
            )

        return {
            "answer": self._synthesize(q, results),
            "grounded": True,
            "citations": citations,
            "passages": passages,
        }