<div align="center">

<img src="./frontend/public/favicon.svg" alt="RepoPilot AI Logo" width="76" height="76" />

# RepoPilot AI

### Know what your code changes could break — before they happen.

**Deterministic Python AST dependency mapping, reverse-dependency blast radius analysis, transparent 0–100 change-risk scoring, and regression test planning — wrapped in an optical iOS 26 Liquid Glass interface.**

<br />

[![Live Demo](https://img.shields.io/badge/Live%20Demo-repopilot--ai--iota.vercel.app-0A84FF?style=for-the-badge&logo=vercel&logoColor=white)](https://repopilot-ai-iota.vercel.app)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-Watch%20on%20Google%20Drive-EA4335?style=for-the-badge&logo=googledrive&logoColor=white)](https://drive.google.com/file/d/1EyYUT3b0vg01081wMyZUrBg4LMNmDbSH/view?usp=sharing)
[![GitHub](https://img.shields.io/badge/Source-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/rudrakhairnar16-bit/repopilot-ai)
[![Python AST](https://img.shields.io/badge/Engine-Python%203.12%20AST%20%2B%20FastAPI-3776AB?style=for-the-badge&logo=python&logoColor=white)](./analyzer)
[![React 19](https://img.shields.io/badge/UI-React%2019%20%2B%20Vite%207%20%2B%20Tailwind%20v4-38BDF8?style=for-the-badge&logo=react&logoColor=white)](./frontend)

<br />

<img src="./docs/assets/overview.png" alt="RepoPilot AI Overview Dashboard" width="100%" />

</div>

---

## Why RepoPilot AI?

Every software team ships a "tiny, harmless" edit to a utility module — and hours later, a seemingly unrelated CLI, API handler, or downstream package breaks in production.

Most tools force an unacceptable trade-off:
- **Black-box AI guesses** that hallucinate dependencies and offer unexplainable risk scores.
- **Heavy enterprise platforms** that require cloud repo access, CI pipelines, and minutes of indexing.

**RepoPilot AI** takes a principled engineering approach: **zero code execution, zero black-box risk math, zero setup friction.** Upload any Python repository `.zip` (or explore the built-in `sample-repo` in one click) and immediately trace real AST import chains, quantify change risk transparently, match existing test coverage, and export a shareable HTML/JSON report.

---

## Key Features

- **Real Python AST Parsing (Zero Code Execution)** — Parses `.py` files statically using Python's stdlib `ast` module and builds a directed module graph with NetworkX, capturing functions, classes, public interfaces, syntax errors, and exact import line numbers (`L1`, `L3`, `L4`).
- **Interactive Topological Impact Graph** — Custom layered DAG layout powered by React Flow prevents overlapping nodes. Select any module to simulate modifying it and watch **direct (`d1`)** and **transitive (`d2+`)** dependents illuminate with animated semantic propagation paths and a live symbol inspector.
- **Transparent 0–100 Heuristic Risk Engine** — Every single point is auditable across five weighted factors:
  - Affected modules (`0–30 pts`)
  - Reverse-dependency depth (`0–25 pts`)
  - Public interface surface (`0–20 pts`)
  - Missing related tests (`0–15 pts`) — toggle interactively to model test-coverage impact in real time
  - Static syntax findings (`0–10 pts`)
- **Automated Regression Test Planner** — Detects existing unit tests by naming convention (`test_<module>.py`) and generates structured verification scenarios for every uncovered downstream module.
- **One-Click Report Export** — Generates a polished, self-contained HTML analysis report (ready for PR attachments or hackathon judges) plus structured JSON copy.
- **Secure ZIP Validation** — Rejects path traversal (`..`, absolute paths), disallowed file extensions, malformed archives, oversized files (`> 50 MB`), and excessive file counts (`> 2,000`). Uploaded source is never executed and never permanently stored.
- **Optical iOS 26 Liquid Glass & Motion System** — Built with translucent layered glass panels, `backdrop-filter: blur() saturate()`, directional specular rim highlights, `motion/react` spring presets, morphing `layoutId` pills, `AnimatePresence` transitions, and full `prefers-reduced-motion` accessibility support.

---

## Demo

- **Live App (Vercel):** [repopilot-ai-iota.vercel.app](https://repopilot-ai-iota.vercel.app)
- **Full Demo Video (Google Drive):** [Watch walkthrough covering all 6 routes](https://drive.google.com/file/d/1EyYUT3b0vg01081wMyZUrBg4LMNmDbSH/view?usp=sharing)
- **Local Recording:** `frontend/screenshots/demo-RepoPilotAI.webm`

---

## Product Tour

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. Repository Overview</strong><br />
      Hydrated KPIs, live reverse-dependency topology preview, radial risk snapshot, and recent runs.<br /><br />
      <img src="./docs/assets/overview.png" alt="RepoPilot AI Repository Overview" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>2. Analyze Repository</strong><br />
      Switch between local directory paths and drag-and-drop ZIP upload with AST module discovery.<br /><br />
      <img src="./docs/assets/analyze.png" alt="RepoPilot AI Analyze Repository" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. Impact Graph &amp; Propagation Paths</strong><br />
      Click any node to inspect symbols and trace direct (<code>d1</code>) vs. transitive (<code>d2+</code>) blast radius live.<br /><br />
      <img src="./docs/assets/impact-graph.png" alt="RepoPilot AI Impact Graph" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>4. Risk Intelligence</strong><br />
      Radial risk gauge, horizontal Recharts factor breakdown, and interactive test-coverage toggle.<br /><br />
      <img src="./docs/assets/risk-intelligence.png" alt="RepoPilot AI Risk Intelligence" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. Regression Test Planner</strong><br />
      Distinguishes matched unit test suites from generated verification scenarios with expandable accordions.<br /><br />
      <img src="./docs/assets/test-planner.png" alt="RepoPilot AI Test Planner" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>6. Exportable Reports</strong><br />
      Self-contained HTML report export and structured JSON copy with instant toast feedback.<br /><br />
      <img src="./docs/assets/reports.png" alt="RepoPilot AI Reports" width="100%" />
    </td>
  </tr>
</table>

<details>
<summary><strong>Mobile Responsive Views (390×844)</strong> — iOS Liquid Glass navigation drawer &amp; touch-friendly graph</summary>
<br />
<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/assets/mobile-overview.png" alt="Mobile Overview" width="280" />
      <br /><sub>Mobile Overview (390×844)</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/assets/mobile-impact.png" alt="Mobile Impact Graph" width="280" />
      <br /><sub>Mobile Impact Graph (390×844)</sub>
    </td>
  </tr>
</table>
</details>

---

## Architecture

RepoPilot AI supports **two seamless runtime modes** from one codebase:

```mermaid
flowchart LR
    U["Developer / Browser"] --> FE["React 19 + Vite 7 + Tailwind v4<br/>(iOS Liquid Glass UI + React Flow + Recharts)"]

    subgraph Local["Local Development Mode"]
        BE["Node.js + Express<br/>Upload Validation &amp; Orchestration"]
        PY_L["Python FastAPI Analyzer<br/>(127.0.0.1:8000)"]
        BE --> PY_L
    end

    subgraph Cloud["Vercel Production Mode"]
        PY_V["Vercel Python 3.12 Serverless<br/>api/index.py (FastAPI)"]
    end

    FE -- "VITE_API_BASE / localhost:4000" --> BE
    FE -- "Same-origin /api/*" --> PY_V

    PY_L --> CORE["Shared analyzer/ Engine<br/>ast_parser · impact · risk · tests"]
    PY_V --> CORE
```

### Repository Structure

```text
repopilot-ai/
├── analyzer/                # Core Python static analysis engine (zero code execution)
│   ├── ast_parser.py        # stdlib ast parsing: imports, functions, classes, syntax errors
│   ├── impact.py            # BFS reverse-dependency traversal (direct & transitive)
│   ├── risk.py              # Transparent 0–100 5-factor heuristic scorer
│   ├── tests.py             # Test file discovery + regression scenario generator
│   ├── app.py               # FastAPI service for local orchestration
│   └── test_analyzer.py     # pytest unit test suite
├── api/
│   └── index.py             # Vercel Python 3.12 serverless adapter (same-origin /api/*)
├── backend/                 # Local Node.js + Express gateway
│   ├── server.js            # Express entrypoint
│   ├── routes/upload.js     # Multer + ZIP safety validation + history persistence
│   ├── routes/analysis.js   # /api/impact, /api/risk, /api/tests endpoints
│   └── services/analysis.js # Spawns and monitors the Python analyzer
├── frontend/                # React 19 + TypeScript + Vite 7 dashboard
│   └── src/
│       ├── context/         # Shared workspace state across all 6 routes
│       ├── components/      # Liquid Glass primitives, DependencyGraph, RiskCharts
│       ├── hooks/           # Reduced-motion safe animation hooks
│       ├── lib/             # Motion tokens, DAG layout algorithm, HTML report builder
│       └── pages/           # Overview, Analyze, Impact, Risk, Tests, Reports
├── sample-repo/             # Built-in Python package for instant one-click demos
├── docs/assets/             # Verified live screenshots
├── requirements.txt         # Vercel Python runtime dependencies
└── vercel.json              # Unified frontend + Python serverless deployment config
```

---

## API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Liveness and runtime identifier |
| `GET` | `/api/history` | Recent analysis runs (seeded with `sample-repo` in cloud mode) |
| `POST` | `/api/analyze-path` | Run static AST analysis on a local directory or `sample-repo` |
| `POST` | `/api/analyze` | Validate and analyze an uploaded `.zip` Python repository |
| `POST` | `/api/impact` | Compute BFS reverse-dependency blast radius for `changed_module` |
| `POST` | `/api/risk` | Compute transparent 0–100 heuristic risk score + 5 factor breakdowns |
| `POST` | `/api/tests` | Match existing tests and generate regression scenarios |
| `POST` | `/api/report` | Return combined repository, impact, risk, and test report payload |

---

## Local Quickstart

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Set up Python environment
```bash
python -m venv .venv
# Windows
.venv\Scripts\python -m pip install -r analyzer/requirements.txt
# macOS / Linux
.venv/bin/python -m pip install -r analyzer/requirements.txt
```

### 2. Start the Node backend (auto-starts the Python analyzer)
```bash
cd backend
npm install
npm start
# Listening on http://localhost:4000 (spawns FastAPI analyzer on http://127.0.0.1:8000)
```

### 3. Start the React frontend
```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

### 4. Optional AI configuration
Copy `.env.example` to `.env` and set `GROQ_API_KEY` if you want optional AI-assisted explanations. RepoPilot AI works fully without any API key using deterministic static analysis.

---

## Verification & Quality Standards

| Check | Result |
| :--- | :--- |
| Production TypeScript & Vite build (`tsc -b && vite build`) | **Pass** |
| Frontend unit tests (`vitest run`) | **Pass** |
| Live desktop (`1440×900`) & mobile (`390×844`) browser QA | **3 iterations, 94/100** |
| Console errors / warnings / page errors / failed requests | **0 / 0 / 0 / 0** |
| Horizontal overflow (desktop & mobile) | **None** |
| Graph node overlap geometry check | **0 overlaps** |
| Live interactive risk-toggle verification (`pkg.math_utils`) | **`71 → 56` (exact −15 pt delta)** |
| Live Vercel full-stack health & endpoint smoke tests | **All `200 OK`** |

---

## Transparent Limitations

- The `0–100` risk score is an **interpretable engineering heuristic**, not a statistically calibrated probability of failure.
- Static Python AST parsing resolves explicit imports; dynamic imports (`importlib`, monkey-patching, runtime plugins) may differ at execution time.
- On Vercel's serverless deployment, analysis history is ephemeral per warm instance and local filesystem paths are unavailable (use **Load sample** or upload any `.zip` archive).

---

## What's Next

- **GitHub PR Bot & Diff Integration** — Automatically run RepoPilot AI on pull requests, detect changed Python files from `git diff`, and post a blast-radius comment with risk breakdown.
- **Multi-Language AST Support** — Extend graph extraction to TypeScript, JavaScript, and Go using Tree-sitter while preserving zero code execution.
- **Historical Risk Persistence & CI Gates** — Persist repository history in Postgres/Supabase and provide configurable risk thresholds for GitHub Actions.
- **Dynamic + Static Coverage Fusion** — Overlay real `pytest --cov` coverage reports onto graph nodes to highlight untested high-fan-in modules.

---

## License

Built for engineering clarity and fast, reliable code-change review.
