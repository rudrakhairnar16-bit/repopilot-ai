# RepoPilot AI — Implementation Plan

**Goal:** MVP that analyzes a Python repo, builds a dependency graph from real AST imports, computes change impact + a transparent 0–100 risk score, recommends regression tests, and exports a report. AI (Groq) optional with deterministic fallback. No code execution.

**Location:** `C:\Users\Rudra\Desktop\RepoPilot AI\`

**Stack (fixed by spec):**
- Frontend: React + TypeScript + Vite + Tailwind + Lucide React + React Flow + Recharts
- Backend: Node.js + Express + Zod + Multer (+ cors)
- Analysis: Python + FastAPI + stdlib `ast` + NetworkX + pytest
- Persistence: local JSON (analysis history), no permanent source storage
- AI: Groq via env var, optional, deterministic fallback

**File ownership (no agent overlaps):**
- `analyzer/*` — Python AST parser, impact traversal, risk scorer, tests
- `backend/*` — Express API, upload validation, orchestration, report generation
- `frontend/*` — React dashboard, React Flow graph, pages
- `sample-repo/*` — built-in sample Python repository

**Build order (per spec):**
1. Skeleton + API contracts (this file)
2. Python analyzer
3. Node backend
4. React frontend
5. Integration + sample data
6. Test full user journey
7. Fix blocking errors
8. Polish + reports
9. Final verification

**Deferred if they threaten the core workflow:** circular-deep edge cases, Obsidian/Neo4j exports, persistent source storage, user auth.

**Definition of Done (spec §10):** all 10 items, verified by running the complete demo flow locally.
