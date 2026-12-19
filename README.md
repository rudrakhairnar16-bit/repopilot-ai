# RepoPilot AI

<div align="center">

**Change-risk studio for Python repositories — static AST analysis, impact blast radius, heuristic risk scoring, test planning, and exportable reports.**

[![Demo Video](https://img.shields.io/badge/🎥_Watch_Demo-Google_Drive-red?style=for-the-badge)](https://drive.google.com/file/d/1EyYUT3b0vg01081wMyZUrBg4LMNmDbSH/view?usp=sharing)
[![Frontend](https://img.shields.io/badge/React-Vite-blue?style=for-the-badge)](http://localhost:5173)
[![Backend](https://img.shields.io/badge/Node.js-Express-green?style=for-the-badge)](http://localhost:4000)
[![Analyzer](https://img.shields.io/badge/Python-FastAPI-purple?style=for-the-badge)](http://localhost:8000)

</div>

---

## 🎬 Demo

**[▶️ Watch the full demo video on Google Drive](https://drive.google.com/file/d/1EyYUT3b0vg01081wMyZUrBg4LMNmDbSH/view?usp=sharing)**

Walkthrough: Overview → Analyze (load sample repo) → Impact graph (`pkg.math_utils`) → Risk intelligence → Test planner → Report generation.

**Video file:** `frontend/screenshots/demo-RepoPilotAI.webm`

---

## 🏆 What RepoPilot AI does

RepoPilot AI parses Python source files using the standard library `ast` module (code is **never executed**), extracts modules, symbols, classes, and import edges, then computes:

| Feature | What it gives you |
|---------|-------------------|
| **Dependency Graph** | Interactive reverse-dependency visualization of your entire codebase |
| **Impact Blast Radius** | Exactly which modules break when you change one — with depth and propagation paths |
| **Risk Score** | Transparent 0–100 heuristic across five auditable factors |
| **Test Planner** | Matches existing tests + generates targeted regression scenarios |
| **Reports** | Exportable HTML/JSON snapshots for code review and submission |

---

## 🏗 Architecture

Three independent layers, each on its own port:

```text
┌─────────────┐      REST API      ┌──────────────┘
│   Browser   │ ◄───────────────── │   Backend    │  Node.js + Express
│  React Vite │                    │   Port 4000  │
│   Port 5173 │                    └──────────────┘
└─────────────┘                           │ spawns Python subprocess
                                          ▼
                                   ┌──────────────┐
                                   │   Analyzer   │  Python FastAPI
                                   │   Port 8000  │  stdlib ast + networkx
                                   └──────────────┘
```

| Layer | Tech | Port | Health |
|-------|------|------|--------|
| Analyzer | Python FastAPI | `8000` | `/health` |
| Backend | Node.js Express | `4000` | `/api/health` |
| Frontend | React + Vite | `5173` | — |

---

## 📸 Screenshots

Recorded demo video and screen captures live in:

```
frontend/screenshots/demo-RepoPilotAI.webm
```

The demo covers all six pages: **Overview, Analyze, Impact, Risk, Tests, Reports**.

---

## 🚀 Quick start

### Prerequisites
- Node.js 18+
- Python 3.10+

### 1. Analyzer (Python) — `:8000`
```bash
cd analyzer
python -m venv .venv
# Windows: .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate
pip install fastapi uvicorn networkx
uvicorn analyzer:app --reload --port 8000
```

### 2. Backend (Node.js) — `:4000`
```bash
cd backend
npm install
node server.js
```

### 3. Frontend (React) — `:5173`
```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`**

---

## 📁 Project structure

```
RepoPilot AI/
├── analyzer/            # Python FastAPI AST analyzer
│   ├── ast_parser.py    # AST parsing: imports, functions, classes
│   ├── impact.py        # Reverse-dependency impact traversal
│   ├── risk.py          # Transparent 0–100 heuristic risk score
│   ├── tests.py         # Regression test recommendations
│   └── app.py           # FastAPI app
├── backend/             # Node.js Express API
│   ├── server.js        # Entry point
│   └── routes/          # /api/analyze, /api/impact, /api/risk, /api/tests, /api/report
├── frontend/            # React + Vite dashboard
│   ├── src/
│   │   ├── pages/       # Overview, Analyze, Impact, Risk, Tests, Reports
│   │   ├── components/  # Button, Card, Input, Badge, dependency graph
│   │   ├── context/     # RepoPilot state management
│   │   └── lib/         # report-html, layout, motion tokens
│   └── screenshots/     # Demo video
├── sample-repo/         # Built-in Python sample project
└── README.md
```

---

## 🔒 Safety & correctness

- **Code is never executed** — only statically parsed with `stdlib ast`
- **No hardcoded results** — every metric comes from real analyzer APIs
- **No API keys committed** — Groq AI optional with deterministic fallback
- **No fake functionality** — no placeholder buttons, no fake metrics

---

## 🤖 Built with

React · Vite · Tailwind CSS · Lucide React · Framer Motion · FastAPI · NetworkX · Node.js · Express  
Demo video recorded with Playwright.

---

> 🤖 Generated with [Claude Code](https://claude.com/claude-code)
