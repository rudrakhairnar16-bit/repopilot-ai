"""Change-impact traversal over the module dependency graph.

Given a changed module, finds the reverse dependency chain (every module that,
directly or transitively, imports it) and classifies each impact as direct or
transitive.
"""

from __future__ import annotations

from collections import deque
from typing import Optional

from .ast_parser import Module


def reverse_dependencies(
    modules: dict[str, Module],
    changed_module: str,
    edges: list[dict],
) -> dict:
    """Return affected modules for ``changed_module``.

    Builds a reverse adjacency list (target -> list of sources that import it)
    from ``edges`` (source imports target) and BFSes from the changed module.

    Returns:
      {
        "changed_module": str,
        "affected": [ {module, kind: "direct"|"transitive", depth, path: [...]} ],
        "total_affected": int,
        "max_depth": int,
      }
    """
    # target -> [sources that import it]
    reverse: dict[str, list[str]] = {}
    # source -> target for path reconstruction
    forward: dict[str, list[str]] = {}
    for edge in edges:
        src = edge["source"]
        tgt = edge["target"]
        reverse.setdefault(tgt, []).append(src)
        forward.setdefault(src, []).append(tgt)

    if changed_module not in modules:
        return {
            "changed_module": changed_module,
            "affected": [],
            "total_affected": 0,
            "max_depth": 0,
            "error": f"module {changed_module!r} not found",
        }

    # BFS over reverse edges starting from changed_module.
    affected: dict[str, dict] = {}
    queue: deque[tuple[str, int, list[str]]] = deque()
    queue.append((changed_module, 0, [changed_module]))
    visited = {changed_module}

    while queue:
        current, depth, path = queue.popleft()
        for src in reverse.get(current, []):
            if src in visited:
                continue
            visited.add(src)
            new_path = path + [src]
            affected[src] = {
                "module": src,
                "kind": "direct" if depth + 1 == 1 else "transitive",
                "depth": depth + 1,
                "path": new_path,
            }
            queue.append((src, depth + 1, new_path))

    affected_list = sorted(affected.values(), key=lambda a: (a["depth"], a["module"]))
    max_depth = max((a["depth"] for a in affected_list), default=0)

    return {
        "changed_module": changed_module,
        "affected": affected_list,
        "total_affected": len(affected_list),
        "max_depth": max_depth,
    }
