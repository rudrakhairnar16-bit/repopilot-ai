"""AST-based static analysis for Python repositories.

Parses Python source files with the standard-library ``ast`` module, extracts
imports, functions and classes, detects syntax errors, and builds a directed
module dependency graph with source file + line-number evidence.

Never executes uploaded source code.
"""

from __future__ import annotations

import ast
import os
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class Function:
    name: str
    line: int
    is_public: bool = True


@dataclass
class Class:
    name: str
    line: int
    methods: list[Function] = field(default_factory=list)
    is_public: bool = True


@dataclass
class Import:
    module: str
    line: int


@dataclass
class Module:
    id: str              # dotted module path, e.g. "pkg.mod"
    file: str            # absolute source path
    rel_path: str        # path relative to repo root
    imports: list[Import] = field(default_factory=list)
    functions: list[Function] = field(default_factory=list)
    classes: list[Class] = field(default_factory=list)
    syntax_error: Optional[str] = None


def _module_id(rel_path: str) -> str:
    base = rel_path.replace(os.sep, "/")
    if base.endswith(".py"):
        base = base[:-3]
    parts = [p for p in base.split("/") if p and p not in (".", "..")]
    if parts and parts[-1] == "__init__":
        parts = parts[:-1]
    return ".".join(parts) if parts else "<root>"


def _public(name: str) -> bool:
    return not name.startswith("_")


def parse_file(file_path: str, repo_root: str) -> Module:
    rel_path = os.path.relpath(file_path, repo_root)
    mod_id = _module_id(rel_path)

    with open(file_path, "r", encoding="utf-8", errors="replace") as fh:
        source = fh.read()

    module = Module(id=mod_id, file=file_path, rel_path=rel_path)

    try:
        tree = ast.parse(source, filename=file_path)
    except SyntaxError as exc:
        module.syntax_error = f"line {exc.lineno}: {exc.msg}"
        return module

    for node in tree.body:
        if isinstance(node, ast.Import):
            for alias in node.names:
                module.imports.append(Import(module=alias.name, line=node.lineno))
        elif isinstance(node, ast.ImportFrom):
            if node.module:
                module.imports.append(Import(module=node.module, line=node.lineno))
        elif isinstance(node, ast.FunctionDef):
            module.functions.append(
                Function(name=node.name, line=node.lineno, is_public=_public(node.name))
            )
        elif isinstance(node, ast.ClassDef):
            methods: list[Function] = []
            for item in node.body:
                if isinstance(item, ast.FunctionDef):
                    methods.append(
                        Function(name=item.name, line=item.lineno, is_public=_public(item.name))
                    )
            module.classes.append(
                Class(name=node.name, line=node.lineno, methods=methods, is_public=_public(node.name))
            )

    return module


def analyze_repository(repo_root: str) -> dict[str, Module]:
    modules: dict[str, Module] = {}
    for dirpath, dirs, files in os.walk(repo_root):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("__pycache__", "node_modules")]
        for fname in files:
            if not fname.endswith(".py"):
                continue
            file_path = os.path.join(dirpath, fname)
            module = parse_file(file_path, repo_root)
            modules[module.id] = module
    return modules


def build_graph(modules: dict[str, Module]) -> dict:
    nodes = []
    edges = []
    seen_edges = set()

    for mod_id, mod in modules.items():
        nodes.append({
            "id": mod_id,
            "file": mod.file,
            "rel_path": mod.rel_path,
            "syntax_error": mod.syntax_error,
            "function_count": len(mod.functions),
            "class_count": len(mod.classes),
            "import_count": len(mod.imports),
        })
        for imp in mod.imports:
            key = (mod_id, imp.module)
            if key in seen_edges:
                continue
            seen_edges.add(key)
            edges.append({
                "id": f"e-{len(edges)}",
                "source": mod_id,
                "target": imp.module,
                "label": imp.module,
                "line": imp.line,
            })

    return {"nodes": nodes, "edges": edges}
