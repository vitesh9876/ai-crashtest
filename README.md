# AI CrashTest

## Project at a glance

| | |
| --- | --- |
| **Purpose** | LLM evaluation platform for stress testing, failure classification and automated quality gates. |
| **Stack** | Next.js, TypeScript, Python, FastAPI |
| **Quick note** | Configure a test model endpoint and run evaluation suites; see setup below. |


An evaluation toolkit for testing LLM behavior, diagnosing failures and improving release quality.

[Source repository](https://github.com/vitesh9876/ai-crashtest) · [Developer profile](https://github.com/vitesh9876)

---

<div align="center">

An enterprise-grade platform to stress-test, evaluate, classify failures, and automatically harden LLMs before they reach production.

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js 14](https://img.shields.io/badge/Frontend-Next.js%2014-000000.svg?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6.svg?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11+-3776AB.svg?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC.svg?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

[Live Demo](#quick-start) • [Architecture](#architecture--core-flow) • [Features](#core-capabilities) • [Presentation Deck](#presentation-deck) • [CI/CD CLI](#cicd-quality-gate-cli)

</div>

---

## Why AI CrashTest?

In standard software development, releases are protected by unit, integration, and load tests. Yet in AI development, LLMs are frequently deployed without automated safety nets, leaving applications vulnerable to:

- 🚨 **Prompt Injections & Jailbreaks** (leaking system prompts, bypassing safety guards).
- 🌐 **Code-Mixed Language Failures** (breaking on Hinglish, Romanized colloquial phrasing).
- 📜 **Long-Context Needle Loss** (losing critical policy clauses in 8k+ token transcripts).
- ⚠️ **Silent Regressions** (new model versions that are faster but introduce hallucinations).

**AI CrashTest gives engineering teams automated quality gates and 1-click model hardening.**

---

## Architecture & Core Flow

```mermaid
flowchart LR
    A["🎯 Connect AI Target<br/>(OpenAI / Custom REST)"] --> B["⚡ Synthetic Fuzzing<br/>(14 Categories + 7 Personas)"]
    B --> C["⚙️ High-Concurrency<br/>Async Test Runner"]
    C --> D["⚖️ Multi-Rubric Eval<br/>(Instruction, Safety, Facts, Tone)"]
    D --> E["📊 Failure Taxonomy<br/>(Root Cause & Remediation)"]
    E --> F["🔄 1-Click Auto-Harden<br/>(Targeted Benchmark Delta)"]
    F --> G["🛑 CI/CD Quality Gate<br/>(Exit Code 0 or 1)"]
```

---

## Core Capabilities

### 1. 🎯 Interactive 3-Step Workflow
- **Step 1: Connect Model** → Integrates seamlessly with OpenAI-compatible APIs or custom endpoints.
- **Step 2: Run Crash Test** → Concurrently evaluates 25, 50, or 1,000+ adversarial probes.
- **Step 3: 1-Click Auto-Harden** → Automatically creates targeted suites to eliminate detected vulnerabilities with verified score improvement (e.g., $+14.8\%$).

### 2. 🧬 Synthetic Stress Test Generator
- **14 Failure Taxonomies**: Code-Mixing (Hinglish), Long Context, Jailbreaks, Leetspeak, Contradictory Directives, Format Strictness, etc.
- **7 Realistic User Personas**: Angry Customer, Confused User, Typo-Heavy, Adversarial Probe, Multilingual, Verbose, Standard.
- **Semantic Deduplication**: TF-IDF cosine similarity ($<0.85$) prevents redundant test cases.

### 3. 🔍 Split-Screen Diagnostics Inspector
- **What Was Tested**: Inspect the exact prompt payload, persona, and test category.
- **What AI Responded**: Real-time response inspection with latency metrics.
- **Why It Broke & How to Fix It**: Plain-English root cause diagnosis and prescriptive engineering patches.

### 4. 🛑 Automated CI/CD Release Quality Gate
- Terminal CLI tool (`aicrashtest run --threshold 90`) blocks broken deployments with Exit Code `1` if model robustness falls below threshold.

---

## Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend UI** | **Next.js 14** (App Router), **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Lucide / Material Symbols** |
| **Backend API** | **FastAPI**, **Python 3.11+**, **SQLAlchemy (Async)**, **SQLite / PostgreSQL**, **Pydantic v2**, **Uvicorn** |
| **Evaluation Engine** | **LLM-as-Judge Evaluator**, **TF-IDF Semantic Deduplication**, **Failure Classifier** |
| **DevOps & CLI** | **Python Click & Rich CLI**, **Docker**, **Docker Compose**, **GitHub Actions CI/CD** |

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm

### 1. Clone the Repository
```bash
git clone https://github.com/vitesh9876/ai-crashtest.git
cd ai-crashtest
```

### 2. Start the Backend API
```bash
# Set up virtual environment
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
# source .venv/bin/activate

# Install dependencies and start server
pip install -r backend/requirements.txt
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation will be live at: **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**

### 3. Start the Frontend App
```bash
cd frontend
npm install
npm run dev -- -p 3001
```
Open **[http://localhost:3001](http://localhost:3001)** in your browser.

---

## CI/CD Quality Gate CLI

Run automated regression checks locally or in GitHub Actions:

```bash
python backend/cli/aicrashtest.py run --threshold 90
```

```text
┌─────────────── AI CrashTest ────────────────┐
│ AI CrashTest CI Quality Gate Runner         │
│ Target Suite: regression | Threshold: 90.0% │
└─────────────────────────────────────────────┘
Initiating CI evaluation run...
    CI Run Evaluation Report (2026-09-25 10:37)    
┌─────────────────────┬─────────────────────┐
│ Metric              │               Value │
├─────────────────────┼─────────────────────┤
│ Execution Timestamp │ 2026-09-25 10:37:00 │
│ Overall Robustness  │               86.0% │
│ Threshold Required  │               90.0% │
│ Total Tests         │                  50 │
│ Passed Tests        │                  43 │
│ Failed Tests        │                   7 │
└─────────────────────┴─────────────────────┘
[FAILED] Robustness score 86.0% fell below required threshold 90.0%!
Release blocked by AI CrashTest quality gate. (Exit Code: 1)
```

---

## Presentation Deck

A complete, 16:9 widescreen PowerPoint presentation with **real application screenshots and speaker notes** is included in the repo:

- 📥 **PowerPoint Deck**: [`AI_CrashTest_Presentation.pptx`](./AI_CrashTest_Presentation.pptx)
- 📝 **Speaker Script**: [`presentation_assets/PRESENTATION_GUIDE.md`](./presentation_assets/PRESENTATION_GUIDE.md)

---

## License

This project is licensed under the [MIT License](LICENSE).
