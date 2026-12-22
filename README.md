# KLH Academic Rules RAG Assistant (GENesis AI 1.0 Hackathon)

Grounded Retrieval-Augmented Generation (RAG) web portal for the **Y25 B.Tech. Artificial Intelligence and Data Science** regulations (`KLH_Document.pdf`).

## Setup & Run

### 1. Backend
```bash
python -m venv .venv
source .venv/bin/activate   # PowerShell: .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
python -m backend.ingest
uvicorn backend.app:app --reload --port 8000
