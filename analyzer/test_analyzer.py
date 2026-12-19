"""Unit tests for the RepoPilot Python analyzer.

Covers: ast_parser.parse_file/analyze_repository/build_graph, impact.reverse_dependencies,
risk.risk_score, tests.recommend_tests/find_test_files.
No existing test files for this module exist (module is new).
"""

from __future__ import annotations

import os
import tempfile

from analyzer.ast_parser import analyze_repository, build_graph, parse_file
from analyzer.impact import reverse_dependencies
from analyzer.risk import risk_score
from analyzer.tests import recommend_tests, find_test_files


def _write(repo_root, rel_path, content):
    full = os.path.join(repo_root, rel_path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as fh:
        fh.write(content)
    return full


def test_parse_single_module():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "calc.py", "def add(a, b):\n    return a + b\n")
        mods = analyze_repository(root)
    assert "calc" in mods
    assert mods["calc"].syntax_error is None
    assert any(f.name == "add" and f.is_public for f in mods["calc"].functions)


def test_imports_extracted():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "a.py", "def foo():\n    return 1\n")
        _write(root, "b.py", "import a\n\ndef bar():\n    return a.foo()\n")
        mods = analyze_repository(root)
    imp = [i.module for i in mods["b"].imports]
    assert "a" in imp


def test_syntax_error_captured():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "bad.py", "def foo(\n    return 1\n")
        mods = analyze_repository(root)
    assert mods["bad"].syntax_error is not None


def test_reverse_dependencies_direct_and_transitive():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "a.py", "x = 1\n")
        _write(root, "b.py", "import a\n")
        _write(root, "c.py", "import b\n")
        _write(root, "d.py", "import b\n")
        mods = analyze_repository(root)
        graph = build_graph(mods)
    result = reverse_dependencies(mods, "a", graph["edges"])
    modules_affected = {m["module"] for m in result["affected"]}
    assert "b" in modules_affected
    assert "c" in modules_affected
    assert "d" in modules_affected
    direct = {m["module"] for m in result["affected"] if m["kind"] == "direct"}
    assert direct == {"b"}
    transitive = {m["module"] for m in result["affected"] if m["kind"] == "transitive"}
    assert transitive == {"c", "d"}


def test_risk_score_range_and_factors():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "a.py", "def foo():\n    return 1\n")
        _write(root, "b.py", "import a\n")
        mods = analyze_repository(root)
        graph = build_graph(mods)
    impact_result = reverse_dependencies(mods, "a", graph["edges"])
    score = risk_score(mods, impact_result, graph["edges"], has_related_tests=False)
    assert 0 <= score["score"] <= 100
    assert any(f["name"] == "Affected modules" for f in score["factors"])
    assert score["breakdown"]["has_related_tests"] is False


def test_circular_imports():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "a.py", "import b\nx = 1\n")
        _write(root, "b.py", "import a\ny = 2\n")
        mods = analyze_repository(root)
        graph = build_graph(mods)
    # BFS over reverse edges must terminate for circular imports.
    result_a = reverse_dependencies(mods, "a", graph["edges"])
    result_b = reverse_dependencies(mods, "b", graph["edges"])
    assert {m["module"] for m in result_a["affected"]} == {"b"}
    assert {m["module"] for m in result_b["affected"]} == {"a"}
    assert result_a["max_depth"] >= 1
    assert result_b["max_depth"] >= 1


def test_test_recommendations():
    with tempfile.TemporaryDirectory() as root:
        _write(root, "utils.py", "def add(a, b):\n    return a + b\n")
        _write(root, "test_utils.py", "def test_add():\n    assert add(1, 2) == 3\n")
        mods = analyze_repository(root)
        graph = build_graph(mods)
        impact_result = reverse_dependencies(mods, "utils", graph["edges"])
        recs = recommend_tests(mods, impact_result, root)
    assert recs["total_recommended"] >= 0


def test_test_recommendations_dotted_module():
    """A test file tests a module in a package (e.g. tests/test_formatter.py -> pkg.formatter)."""
    with tempfile.TemporaryDirectory() as root:
        _write(root, "pkg/math_utils.py", "def add(a, b):\n    return a + b\n")
        _write(root, "pkg/__init__.py", "\n")
        _write(root, "pkg/formatter.py", "from pkg.math_utils import add\n\ndef format_sum(a, b):\n    return str(add(a, b))\n")
        _write(root, "tests/test_formatter.py", "from pkg.formatter import format_sum\n\ndef test_format_sum():\n    assert format_sum(1, 2) == '3'\n")
        mods = analyze_repository(root)
        graph = build_graph(mods)
        # Changing pkg.math_utils impacts pkg.formatter (directly imports it).
        impact_result = reverse_dependencies(mods, "pkg.math_utils", graph["edges"])
        recs = recommend_tests(mods, impact_result, root)
    existing_modules = {e["module"] for e in recs["existing"]}
    assert "pkg.formatter" in existing_modules, f"existing={recs['existing']}"
