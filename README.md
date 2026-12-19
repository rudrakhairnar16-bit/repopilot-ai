# RepoPilot AI

**Change-risk studio for Python repositories.** Static AST analysis, interactive dependency graphs, impact blast radius, heuristic risk scoring, test planning, and exportable reports — built for hackathon demos.

## 🎯 What it does

RepoPilot AI parses Python source files using the standard library `ast` module (code is **never executed**), extracts modules, symbols, classes, and import edges, then computes:

- **Dependency graph** — interactive reverse-dependency visualization
- **Impact blast radius** — which modules break when you change one
- **Risk score** — transparent 0–100 heuristic across five auditable factors
- **Test planner** — matches existing tests + generates regression scenarios
- **Reports** — exportable HTML/JSON snapshots for code review

## 🏗 Architecture

Three independent layers, each on its own port:

| Layer | Tech | Port |
|-------|------|------|
| Analyzer | Python FastAPI | `8000` |
| Backend | Node.js Express | `4000` |
| Frontend | React + Vite | `5173` |

```
Browser (React/Vite, 5173)
     ↓ REST API
Express Backend (4000)
     ↓ spawns Python subprocess
FastAPI Analyzer (8000, stdlib ast + networkx)
```

## 🚀 Quick start

### Prerequisites
- Node.js 18+
- Python 3.10+

### 1. Analyzer (Python)
```bash
cd analyzer
python -m venv .venv
# Windows: .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate
pip install fastapi uvicorn networkx
uvicorn analyzer:app --reload --port 8000
```

### 2. Backend (Node)
```bash
cd backend
npm install
node server.js          # :4000
```

### 3. Frontend (React)
```bash
cd frontend
npm install
npm run dev             # :5173
```

Open `http://localhost:5173`

## 📺 Demo

**Demo video:** `frontend/screenshots/demo-RepoPilotAI.webm`

Walkthrough: Overview → Analyze (load sample repo) → Impact graph (`pkg.math_utils`) → Risk intelligence → Test planner → Report generation.

## 📁 Project structure

```
RepoPilot AI/
├── analyzer/            # Python FastAPI AST analyzer
├── backend/             # Node.js Express API
├── frontend/            # React + Vite dashboard
│   ├── src/
│   │   ├── pages/       # Overview, Analyze, Impact, Risk, Tests, Reports
│   │   ├── components/  # Button, Card, Input, Badge, graphs
│   │   ├── context/     # RepoPilot state
│   │   └── lib/         # report-html, layout, motion tokens
│   └── screenshots/     # Demo video
├── sample-repo/         # Built-in Python sample project
└── README.md
```

## 🔒 Safety

- Code is **never executed** — only statically parsed with `ast`
- No hardcoded results, no fake metrics, no API keys committed
- AI integration optional with deterministic fallback

---

Built with React, Vite, Tailwind, Lucide, Framer Motion, FastAPI, NetworkX.  
Demo video recorded with Playwright.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
