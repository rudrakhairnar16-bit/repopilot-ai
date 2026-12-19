# RepoPilot AI Architecture

## Layers
React (Vite) frontend <-> Node.js Express backend <-> Python FastAPI analyzer.

## Data flow
1. User selects a repo path (ZIP upload handled by backend multer + validation).
2. Backend starts the Python analyzer service and calls `POST /analyze`.
3. Analyzer parses `.py` files with stdlib `ast`, never executes code, builds a
   directed module dependency graph with file + line evidence.
4. Backend exposes `/api/impact` (reverse dependency chain), `/api/risk` (0-100
   heuristic score with factors), `/api/tests` (existing + generated tests).
5. Frontend renders the dashboard, React Flow graph, risk breakdown, and test planner.

## Boundaries
- Node handles upload validation, orchestration, report generation, optional AI.
- Python handles AST parsing, dependency extraction, impact traversal, risk calcs.
- AI (Groq) is optional with a deterministic fallback; no fake AI output.

## Persistence
Local JSON analysis history (`backend/data/history.json`). Uploaded source is not
stored permanently by default.
