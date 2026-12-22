import os
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.rag import RAGEngine

ROOT_DIR = Path(__file__).resolve().parent.parent
CHUNKS_PATH = ROOT_DIR / "artifacts" / "chunks.json"

default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
env_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "").split(",")
    if o.strip()
]
allow_origins = list(dict.fromkeys(default_origins + env_origins))

app = FastAPI(title="KLH Academic Rules Assistant")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

engine = RAGEngine(chunks_path=CHUNKS_PATH)


class AskRequest(BaseModel):
    question: str
    top_k: Optional[int] = 5


@app.get("/health")
def health():
    stats = engine.stats()
    return {
        "status": "ok" if stats["total_chunks"] > 0 else "degraded",
        "chunks": stats["total_chunks"],
    }


@app.get("/stats")
def stats():
    return engine.stats()


@app.post("/ask")
def ask(payload: AskRequest):
    return engine.ask(payload.question, top_k=payload.top_k or 5)