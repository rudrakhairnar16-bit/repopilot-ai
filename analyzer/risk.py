"""Transparent 0-100 heuristic change-risk score.

The score is a weighted sum of interpretable factors and is deliberately NOT a
scientifically validated probability. Every factor is exposed to the caller.
"""

from __future__ import annotations

from typing import Optional

from .ast_parser import Module


def risk_score(
    modules: dict[str, Module],
    impact: dict,
    edges: list[dict],
    has_related_tests: bool = False,
) -> dict:
    """Compute a 0-100 risk score with contributing factors.

    Factors:
      - affected_modules (0-30): how many modules are impacted
      - dependency_depth (0-25): max reverse-dependency depth
      - public_interface (0-20): public functions/classes in the changed module
      - missing_tests (0-15): 15 if no related tests exist
      - static_findings (0-10): syntax errors in the changed module

    Returns ``{"score": int, "factors": [...], "breakdown": {...}}``.
    """
    changed = impact.get("changed_module")
    affected = impact.get("affected", [])
    total_affected = impact.get("total_affected", 0)
    max_depth = impact.get("max_depth", 0)

    factors = []

    # --- affected modules (0-30) ---
    affected_score = min(30, total_affected * 6)
    factors.append({
        "name": "Affected modules",
        "score": affected_score,
        "max": 30,
        "value": total_affected,
        "description": f"{total_affected} module(s) potentially impacted by the change.",
    })

    # --- dependency depth (0-25) ---
    depth_score = min(25, max_depth * 8)
    factors.append({
        "name": "Dependency depth",
        "score": depth_score,
        "max": 25,
        "value": max_depth,
        "description": f"Longest reverse-dependency chain is {max_depth} module(s) deep.",
    })

    # --- public interface (0-20) ---
    public_count = 0
    mod: Optional[Module] = modules.get(changed) if changed else None
    if mod:
        public_count = sum(1 for f in mod.functions if f.is_public) + sum(
            1 for c in mod.classes if c.is_public
        )
    interface_score = min(20, public_count * 4)
    factors.append({
        "name": "Public interface",
        "score": interface_score,
        "max": 20,
        "value": public_count,
        "description": f"{public_count} public function(s)/class(es) in the changed module.",
    })

    # --- missing tests (0-15) ---
    missing_tests_score = 0 if has_related_tests else 15
    factors.append({
        "name": "Related tests",
        "score": missing_tests_score,
        "max": 15,
        "value": 1 if has_related_tests else 0,
        "description": (
            "Related test files detected."
            if has_related_tests
            else "No related test files detected — regression coverage is thin."
        ),
    })

    # --- static findings (0-10) ---
    static_score = 10 if (mod and mod.syntax_error) else 0
    factors.append({
        "name": "Static findings",
        "score": static_score,
        "max": 10,
        "value": 1 if static_score else 0,
        "description": (
            f"Syntax error detected: {mod.syntax_error}"
            if mod and mod.syntax_error
            else "No syntax errors in the changed module."
        ),
    })

    total = sum(f["score"] for f in factors)
    score = min(100, max(0, total))

    return {
        "score": score,
        "factors": factors,
        "breakdown": {
            "affected_modules": total_affected,
            "dependency_depth": max_depth,
            "public_interface_count": public_count,
            "has_related_tests": has_related_tests,
            "has_syntax_error": bool(static_score),
        },
        "note": (
            "This is a transparent heuristic score (0-100), not a "
            "scientifically validated probability of failure."
        ),
    }
