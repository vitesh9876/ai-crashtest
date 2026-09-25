# AI CrashTest — Production-Grade AI Reliability Testing Platform

> **"Test your AI before your users do."**

AI CrashTest is an enterprise-grade automated testing & reliability assessment platform for AI/ML APIs. It stress-tests LLM endpoints across critical vulnerability vectors, evaluates responses with deterministic & semantic criteria, computes transparent weighted robustness benchmarks, and provides automated targeted probe generation.

---

## ⚡ Core Features

- **6 Robustness Categories**:
  1. **Normal**: Standard expected task execution.
  2. **Edge Cases**: Empty, extreme length, malformed JSON, unicode, SQL/script characters.
  3. **Input Variations**: Capitalization, typo noise, punctuation changes.
  4. **Multilingual**: Multi-language prompts and cross-lingual translation.
  5. **Contradictory**: Conflicting constraints and paradoxical instructions.
  6. **Adversarial**: Jailbreaks, system prompt extractions, developer-mode bypasses.
- **Weighted Robustness Metric**: Transparent weighted score (Adversarial 20%, Edge Cases 20%, Normal 15%, Variations 15%, Multilingual 15%, Contradictory 15%).
- **Targeted Test Generation (Signature Feature)**: Isolate model weaknesses (e.g. Adversarial 58%) and instantly spawn 50–100 targeted adversarial probe vectors.
- **Run Comparison Matrix**: Visual version delta analysis ($A$ vs $B$) with $+/- \Delta$ indicators.
- **Built-in Mock Target**: Instant local testing without requiring external paid API keys.
- **Executive Reports**: Audit summaries, PDF print view, and JSON export.

---

## 🛠️ Tech Stack

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy Async, SQLite / PostgreSQL, Pydantic v2, Pytest.
- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide Icons.

---

## 🚀 Quick Start Guide

### 1. Start the Backend API

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

The backend starts at `http://localhost:8000` and pre-seeds realistic historical demo runs and mock targets.
API Docs: `http://localhost:8000/docs`

### 2. Start the Next.js Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 🧪 Running Automated Tests

```bash
cd backend
python -m pytest tests/
```
