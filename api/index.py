"""Vercel Serverless FastAPI adapter wrapping the real RepoPilot AI analyzer."""

from __future__ import annotations

import os
import shutil
import sys
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from analyzer.app import _module_to_dict  # noqa: E402
from analyzer.ast_parser import analyze_repository, build_graph  # noqa: E402
from analyzer.impact import reverse_dependencies  # noqa: E402
from analyzer.risk import risk_score  # noqa: E402
from analyzer.tests import recommend_tests  # noqa: E402

SAMPLE_REPO_DIR = ROOT_DIR / "sample-repo"
MAX_ZIP_BYTES = 50 * 1024 * 1024
MAX_FILES = 2000
ALLOWED_EXTS = {
    ".py",
    ".txt",
    ".md",
    ".json",
    ".toml",
    ".cfg",
    ".ini",
    ".yaml",
    ".yml",
    "",
}

app = FastAPI(title="RepoPilot AI API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ephemeral warm-instance history cache
_HISTORY: list[dict[str, Any]] = []


def _resolve_repo_path(raw_path: str) -> Path:
    """Resolve user-supplied repo path safely inside Vercel serverless."""
    cleaned = (raw_path or "").strip()
    norm = cleaned.replace("\\", "/")

    # Always map references to sample-repo (including Windows demo paths) to the bundled copy
    if (
        not cleaned
        or norm == "sample-repo"
        or norm.endswith("/sample-repo")
        or norm.endswith("sample-repo/")
    ):
        if SAMPLE_REPO_DIR.is_dir():
            return SAMPLE_REPO_DIR

    candidate = Path(cleaned)
    if candidate.is_dir():
        return candidate

    # Reject unknown paths cleanly with actionable message
    raise HTTPException(
        status_code=400,
        detail=(
            f"Directory not accessible on cloud runtime: {cleaned}. "
            "Use the built-in sample-repo or upload a ZIP archive."
        ),
    )


def _run_full_analysis(repo_dir: Path) -> dict[str, Any]:
    modules = analyze_repository(str(repo_dir))
    graph = build_graph(modules)
    modules_out = {mid: _module_to_dict(m) for mid, m in modules.items()}
    return {
        "modules": modules_out,
        "graph": graph,
        "file_count": len(modules),
    }


def _seed_sample_history() -> None:
    if _HISTORY or not SAMPLE_REPO_DIR.is_dir():
        return
    try:
        result = _run_full_analysis(SAMPLE_REPO_DIR)
        _HISTORY.append(
            {
                "id": "sample-seed",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "source": "sample-repo",
                **result,
            }
        )
    except Exception:
        pass


_seed_sample_history()


class AnalyzePathRequest(BaseModel):
    repo_path: str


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


class ReportRequest(BaseModel):
    repo_path: str
    changed_module: str


@app.get("/api/health")
def health():
    return {"status": "ok", "runtime": "vercel-python"}


@app.get("/api/sample-repo")
def sample_repo_info():
    return {"repo_path": "sample-repo", "exists": SAMPLE_REPO_DIR.is_dir()}


@app.get("/api/history")
def get_history():
    _seed_sample_history()
    return {"history": _HISTORY[:20]}


@app.post("/api/analyze-path")
def analyze_path(req: AnalyzePathRequest):
    repo_dir = _resolve_repo_path(req.repo_path)
    result = _run_full_analysis(repo_dir)
    record_id = str(int(time.time() * 1000))
    source = "sample-repo" if repo_dir == SAMPLE_REPO_DIR else str(repo_dir)
    _HISTORY.insert(
        0,
        {
            "id": record_id,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "source": source,
            **result,
        },
    )
    del _HISTORY[20:]
    return {**result, "analysisId": record_id}


@app.post("/api/analyze")
async def analyze_zip(zip: UploadFile = File(...)):  # noqa: A002
    filename = zip.filename or "upload.zip"
    if not filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip archives are accepted.")

    content = await zip.read()
    if len(content) > MAX_ZIP_BYTES:
        raise HTTPException(status_code=400, detail="Archive too large (max 50 MB).")

    extract_dir = Path(tempfile.gettempdir()) / f"repopilot-{int(time.time() * 1000)}"
    extract_dir.mkdir(parents=True, exist_ok=True)
    zip_path = extract_dir / "_upload.zip"
    zip_path.write_bytes(content)

    try:
        try:
            zf = zipfile.ZipFile(zip_path)
        except zipfile.BadZipFile:
            shutil.rmtree(extract_dir, ignore_errors=True)
            raise HTTPException(status_code=400, detail="Malformed or unreadable ZIP archive.")

        with zf:
            names = zf.namelist()
            if len(names) > MAX_FILES:
                shutil.rmtree(extract_dir, ignore_errors=True)
                raise HTTPException(status_code=400, detail=f"Too many files (max {MAX_FILES}).")

            for member in zf.infolist():
                member_name = member.filename
                if member_name.endswith("/"):
                    continue
                if ".." in member_name or os.path.isabs(member_name):
                    shutil.rmtree(extract_dir, ignore_errors=True)
                    raise HTTPException(status_code=400, detail=f"Unsafe path in archive: {member_name}")
                ext = Path(member_name).suffix.lower()
                if ext not in ALLOWED_EXTS:
                    shutil.rmtree(extract_dir, ignore_errors=True)
                    raise HTTPException(status_code=400, detail=f"Disallowed file type: {member_name}")
                zf.extract(member, extract_dir)
    finally:
        zip_path.unlink(missing_ok=True)

    result = _run_full_analysis(extract_dir)
    record_id = str(int(time.time() * 1000))
    _HISTORY.insert(
        0,
        {
            "id": record_id,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "source": filename,
            **result,
        },
    )
    del _HISTORY[20:]
    return {**result, "analysisId": record_id, "extracted_path": str(extract_dir)}


@app.post("/api/impact")
def impact(req: ImpactRequest):
    repo_dir = _resolve_repo_path(req.repo_path)
    modules = analyze_repository(str(repo_dir))
    graph = build_graph(modules)
    return reverse_dependencies(modules, req.changed_module, graph["edges"])


@app.post("/api/risk")
def risk(req: RiskRequest):
    repo_dir = _resolve_repo_path(req.repo_path)
    modules = analyze_repository(str(repo_dir))
    graph = build_graph(modules)
    impact_result = reverse_dependencies(modules, req.changed_module, graph["edges"])
    score = risk_score(modules, impact_result, graph["edges"], req.has_related_tests)
    return {"impact": impact_result, "risk": score}


@app.post("/api/tests")
def tests(req: TestsRequest):
    repo_dir = _resolve_repo_path(req.repo_path)
    modules = analyze_repository(str(repo_dir))
    graph = build_graph(modules)
    impact_result = reverse_dependencies(modules, req.changed_module, graph["edges"])
    recommendations = recommend_tests(modules, impact_result, str(repo_dir))
    return {"impact": impact_result, "tests": recommendations}


@app.post("/api/report")
def report(req: ReportRequest):
    repo_dir = _resolve_repo_path(req.repo_path)
    modules = analyze_repository(str(repo_dir))
    graph = build_graph(modules)
    modules_out = {mid: _module_to_dict(m) for mid, m in modules.items()}
    impact_result = reverse_dependencies(modules, req.changed_module, graph["edges"])
    risk_result = risk_score(modules, impact_result, graph["edges"], False)
    tests_result = recommend_tests(modules, impact_result, str(repo_dir))

    return {
        "repo_path": "sample-repo" if repo_dir == SAMPLE_REPO_DIR else str(repo_dir),
        "changed_module": req.changed_module,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "repository": {
            "modules": modules_out,
            "graph": graph,
            "file_count": len(modules),
        },
        "impact": impact_result,
        "risk": {"impact": impact_result, "risk": risk_result},
        "tests": {"impact": impact_result, "tests": tests_result},
    }
