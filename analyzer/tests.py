"""Regression test recommendations.

Detects test files, associates them with modules by name convention, and
recommends tests for impacted modules. Clearly distinguishes existing tests
from generated suggestions.
"""

from __future__ import annotations

import os
import re
from typing import Optional

from .ast_parser import Module


def _test_module_name(module_id: str) -> str:
    """Candidate test module names for a given module id."""
    parts = module_id.split(".")
    base = parts[-1]
    return f"test_{base}"


def find_test_files(repo_root: str) -> dict[str, str]:
    """Map test file paths to the module they likely test.

    Convention: ``test_<mod>.py`` tests ``<mod>``; matches by basename or by
    dotted module path.
    """
    mapping: dict[str, str] = {}  # test module id -> source module id
    for dirpath, dirs, files in os.walk(repo_root):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("__pycache__", "node_modules")]
        for fname in files:
            if not fname.endswith(".py"):
                continue
            if not (fname.startswith("test_") or fname.endswith("_test.py")):
                continue
            file_path = os.path.join(dirpath, fname)
            rel = os.path.relpath(file_path, repo_root)
            base = rel.replace(os.sep, "/")
            if base.endswith(".py"):
                base = base[:-3]
            parts = [p for p in base.split("/") if p and p not in (".", "..")]
            if parts and parts[-1] == "__init__":
                parts = parts[:-1]
            test_id = ".".join(parts) if parts else "<root>"
            mapping[test_id] = file_path
    return mapping


def _source_guess_from_test(test_id: str) -> str:
    """Guess the source module name from a test module id.

    ``tests.test_math`` -> ``math``; ``test_utils`` -> ``utils``.
    """
    last = test_id.split(".")[-1]
    return last[5:] if last.startswith("test_") else last


def _matches_source(mod_id: str, guess: str) -> bool:
    """Return True if module id ``mod_id`` is the source guessed from a test id."""
    parts = mod_id.split(".")
    last = parts[-1]
    return (
        mod_id == guess
        or mod_id.endswith("." + guess)
        or last == guess
        or last.startswith(guess)
        or guess.startswith(last)
    )


def _is_test_module(mod_id: str) -> bool:
    """Return True if a module id looks like a test module."""
    parts = mod_id.split(".")
    last = parts[-1]
    return last.startswith("test_") or last.endswith("_test")


def recommend_tests(
    modules: dict[str, Module],
    impact: dict,
    repo_root: str,
) -> dict:
    """Build test recommendations for impacted modules.

    Returns:
      {
        "existing": [ {module, test_file} ],
        "generated": [ {module, scenarios: [...]} ],
        "total_recommended": int,
      }
    """
    test_files = find_test_files(repo_root)
    # Invert: source module id -> test file path
    source_to_test: dict[str, str] = {}
    for test_id, path in test_files.items():
        guess = _source_guess_from_test(test_id)
        for mod_id in modules:
            if _matches_source(mod_id, guess):
                source_to_test[mod_id] = path
                break

    impacted_ids = [a["module"] for a in impact.get("affected", [])]
    changed_module = impact.get("changed_module", "")

    # Check the changed module too — it may have existing tests even though
    # it isn't in its own affected list.
    check_ids = []
    if changed_module and changed_module not in check_ids:
        check_ids.append(changed_module)
    for mid in impacted_ids:
        if mid not in check_ids:
            check_ids.append(mid)

    existing = []
    generated = []
    for mod_id in check_ids:
        # Skip test files themselves — they don't need generated tests.
        if _is_test_module(mod_id):
            continue
        if mod_id in source_to_test:
            existing.append({
                "module": mod_id,
                "test_file": source_to_test[mod_id],
            })
        else:
            generated.append({
                "module": mod_id,
                "scenarios": [
                    f"Test that importing {mod_id} still works after the change.",
                    f"Test public functions/classes of {mod_id} return expected values.",
                    f"Test callers of {mod_id} handle its outputs unchanged.",
                ],
            })

    return {
        "existing": existing,
        "generated": generated,
        "total_recommended": len(existing) + len(generated),
    }
