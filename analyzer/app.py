"""FastAPI analysis service.

Exposes:
  POST /analyze        - parse a repo directory, return modules + graph
  POST /impact         - reverse-dependency impact for a changed module
  POST /risk           - heuristic risk score
  POST /tests          - regression test recommendations
  GET  /health         - liveness
"""

from __future__ import annotations

import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from .ast_parser import analyze_repository, build_graph
from .impact import reverse_dependencies
from .risk import risk_score
from .tests import recommend_tests

app = FastAPI(title="RepoPilot AI Analyzer", version="0.1.0")


# --------------------------------------------------------------------------- #
# Request / response models
# --------------------------------------------------------------------------- #
class AnalyzeRequest(BaseModel):
    repo_path: str = Field(..., description="Absolute path to an extracted Python repository")


class AnalyzeResponse(BaseModel):
    modules: dict
    graph: dict
    file_count: int


class ImpactRequest(BaseModel):
    repo_path: str
    changed_module: str


class RiskRequest(BaseModel):
    repo_path: str
    changed_module: str
    has_related_tests: bool = False


class TestsRequest(BaseModel):
    repo_path: str
    changed_module: str


# --------------------------------------------------------------------------- #
# Endpoints
# --------------------------------------------------------------------------- #
@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    if not os.path.isdir(req.repo_path):
        raise HTTPException(status_code=400, detail=f"Not a directory: {req.repo_path}")
    modules = analyze_repository(req.repo_path)
    graph = build_graph(modules)
    # Modules serialise as dicts via dataclass __dict__.
    modules_out = {mid: _module_to_dict(m) for mid, m in modules.items()}
    return {
        "modules": modules_out,
        "graph": graph,
        "file_count": len(modules),
    }


@app.post("/impact")
def impact(req: ImpactRequest):
    if not os.path.isdir(req.repo_path):
        raise HTTPException(status_code=400, detail=f"Not a directory: {req.repo_path}")
    modules = analyze_repository(req.repo_path)
    graph = build_graph(modules)
    result = reverse_dependencies(modules, req.changed_module, graph["edges"])
    return result


@app.post("/risk")
def risk(req: RiskRequest):
    if not os.path.isdir(req.repo_path):
        raise HTTPException(status_code=400, detail=f"Not a directory: {req.repo_path}")
    modules = analyze_repository(req.repo_path)
    graph = build_graph(modules)
    impact_result = reverse_dependencies(modules, req.changed_module, graph["edges"])
    score = risk_score(modules, impact_result, graph["edges"], req.has_related_tests)
    return {"impact": impact_result, "risk": score}


@app.post("/tests")
def tests(req: TestsRequest):
    if not os.path.isdir(req.repo_path):
        raise HTTPException(status_code=400, detail=f"Not a directory: {req.repo_path}")
    modules = analyze_repository(req.repo_path)
    graph = build_graph(modules)
    impact_result = reverse_dependencies(modules, req.changed_module, graph["edges"])
    recommendations = recommend_tests(modules, impact_result, req.repo_path)
    return {"impact": impact_result, "tests": recommendations}


def _module_to_dict(m) -> dict:
    return {
        "id": m.id,
        "file": m.file,
        "rel_path": m.rel_path,
        "imports": [{"module": im.module, "line": im.line} for im in m.imports],
        "function_count": len(m.functions),
        "class_count": len(m.classes),
        "import_count": len(m.imports),
        "functions": [{"name": f.name, "line": f.line, "is_public": f.is_public} for f in m.functions],
        "classes": [
            {
                "name": c.name,
                "line": c.line,
                "is_public": c.is_public,
                "methods": [{"name": f.name, "line": f.line, "is_public": f.is_public} for f in c.methods],
            }
            for c in m.classes
        ],
        "syntax_error": m.syntax_error,
    }
