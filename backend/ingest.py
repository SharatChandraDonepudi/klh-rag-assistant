import json
import os
import re
from pathlib import Path
from typing import Dict, List

import pdfplumber
from pypdf import PdfReader

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_PDF = ROOT_DIR / "data" / "KLH_Document.pdf"
ARTIFACTS_DIR = ROOT_DIR / "artifacts"
CHUNKS_PATH = ARTIFACTS_DIR / "chunks.json"

IGNORE_PATTERNS = [
    r"koneru\s+lakshmaiah",
    r"deemed\s+to\s+be\s+university",
    r"y25\s*:\s*b\.?\s*tech",
    r"artificial\s+intelligence\s+and\s+data\s+science",
    r"^page\s+\d+",
    r"^\d+$",
]


def is_noise_line(line: str) -> bool:
    low = line.lower().strip()
    if not low:
        return True
    return any(re.search(p, low) for p in IGNORE_PATTERNS)


def clean_heading(line: str) -> str:
    s = re.sub(r"[•·▪■\-\*]+", " ", line)
    s = re.sub(r"\s+", " ", s).strip(" :-–—")
    return s


def is_valid_heading(line: str) -> bool:
    s = clean_heading(line)
    if len(s) < 4 or len(s) > 70:
        return False
    if is_noise_line(s):
        return False
    if s[0].islower() or s.endswith((".", ",", ";", ":")):
        return False
    if s.startswith(("Q:", "A:", "Note:", "Table ")):
        return False
    if len(s.split()) > 9:
        return False
    return True


def clean_page_text(text: str) -> str:
    kept = []
    for raw in text.splitlines():
        line = re.sub(r"\s+", " ", raw).strip()
        if not line or is_noise_line(line):
            continue
        kept.append(line)
    return "\n".join(kept)


def table_to_markdown(table: List[List[str]]) -> str:
    rows = []
    for row in table:
        if not row:
            continue
        cells = [re.sub(r"\s+", " ", (c or "").strip()) for c in row]
        if not any(cells):
            continue
        rows.append("| " + " | ".join(cells) + " |")
    if len(rows) < 2:
        return ""
    cols = max(rows[0].count("|") - 1, 1)
    sep = "| " + " | ".join(["---"] * cols) + " |"
    return "\n".join([rows[0], sep] + rows[1:])


def chunk_text(text: str, size: int = 900, overlap: int = 180) -> List[str]:
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if not text:
        return []
    if len(text) <= size:
        return [text]
    out = []
    step = max(size - overlap, 200)
    i = 0
    while i < len(text):
        piece = text[i : i + size].strip()
        if piece:
            out.append(piece)
        if i + size >= len(text):
            break
        i += step
    return out


def ingest_pdf(pdf_path: Path = DEFAULT_PDF) -> List[Dict]:
    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found at {pdf_path}")
    if pdf_path.stat().st_size == 0:
        raise ValueError(f"PDF at {pdf_path} is empty.")

    reader = PdfReader(str(pdf_path))
    chunks: List[Dict] = []
    current_section = "Academic Regulations"
    cid = 0

    with pdfplumber.open(str(pdf_path)) as pdf:
        for idx, page in enumerate(reader.pages):
            page_num = idx + 1
            raw_text = page.extract_text() or ""

            for line in raw_text.splitlines():
                if is_valid_heading(line):
                    current_section = clean_heading(line)
                    break

            cleaned = clean_page_text(raw_text)
            for piece in chunk_text(cleaned):
                cid += 1
                chunks.append(
                    {
                        "id": f"c_{cid}",
                        "page": page_num,
                        "section": current_section,
                        "chunk_type": "text",
                        "text": piece,
                    }
                )

            if idx < len(pdf.pages):
                seen_tables = set()
                for t in pdf.pages[idx].extract_tables() or []:
                    md = table_to_markdown(t)
                    if len(md) < 30:
                        continue
                    sig = re.sub(r"\s+", " ", md)[:220]
                    if sig in seen_tables:
                        continue
                    seen_tables.add(sig)
                    cid += 1
                    chunks.append(
                        {
                            "id": f"t_{cid}",
                            "page": page_num,
                            "section": current_section,
                            "chunk_type": "table",
                            "text": md,
                        }
                    )

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(CHUNKS_PATH, "w", encoding="utf-8") as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)

    text_n = sum(1 for c in chunks if c["chunk_type"] == "text")
    table_n = sum(1 for c in chunks if c["chunk_type"] == "table")
    print(f"Indexed {len(chunks)} chunks ({text_n} text, {table_n} table) -> {CHUNKS_PATH}")
    return chunks


if __name__ == "__main__":
    env_pdf = os.getenv("KLH_PDF_PATH")
    ingest_pdf(Path(env_pdf) if env_pdf else DEFAULT_PDF)