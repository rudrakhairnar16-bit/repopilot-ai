import type { Module } from "../api";

export interface RawEdge {
  id?: string;
  source: string;
  target: string;
  label?: string;
  line?: number;
}

export interface PositionedNode {
  id: string;
  x: number;
  y: number;
  layer: number;
}

/**
 * Computes a clean, deterministic left-to-right layered DAG layout for module
 * dependency graphs so nodes never overlap at (0, 0).
 *
 * Imports point source -> target (source imports target), so core leaf modules
 * (imported by many, importing few) sit naturally on the right while entry
 * points sit on the left — or we orient callers -> dependencies top-to-bottom.
 * Here we use a top-to-bottom (entry points top, core utils bottom) layout
 * which reads cleanly alongside a right-hand inspector panel.
 */
export function computeLayeredLayout(
  modules: Module[],
  edges: RawEdge[],
): Map<string, PositionedNode> {
  const positions = new Map<string, PositionedNode>();
  if (modules.length === 0) return positions;

  const moduleIds = new Set(modules.map((m) => m.id));
  const internalEdges = edges.filter(
    (e) => moduleIds.has(e.source) && moduleIds.has(e.target) && e.source !== e.target,
  );

  // Build adjacency for longest-path layering (entry point -> dependency)
  const outgoing = new Map<string, Set<string>>();
  const incoming = new Map<string, Set<string>>();
  for (const id of moduleIds) {
    outgoing.set(id, new Set());
    incoming.set(id, new Set());
  }
  for (const e of internalEdges) {
    outgoing.get(e.source)!.add(e.target);
    incoming.get(e.target)!.add(e.source);
  }

  // Kahn-based layer assignment with cycle fallback
  const inDegree = new Map<string, number>();
  for (const id of moduleIds) {
    inDegree.set(id, incoming.get(id)!.size);
  }

  const layerMap = new Map<string, number>();
  for (const id of moduleIds) {
    layerMap.set(id, 0);
  }

  const queue: string[] = [];
  for (const id of [...moduleIds].sort()) {
    if ((inDegree.get(id) ?? 0) === 0) {
      queue.push(id);
    }
  }

  const visited = new Set<string>();
  while (queue.length > 0) {
    const curr = queue.shift()!;
    visited.add(curr);
    const currLayer = layerMap.get(curr) ?? 0;
    for (const next of outgoing.get(curr) ?? []) {
      const candidate = currLayer + 1;
      if (candidate > (layerMap.get(next) ?? 0)) {
        layerMap.set(next, Math.min(candidate, moduleIds.size));
      }
      const rem = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, rem);
      if (rem === 0) {
        queue.push(next);
      }
    }
  }

  // Assign any remaining nodes in cycles gently
  let fallbackLayer = Math.max(0, ...layerMap.values());
  for (const id of [...moduleIds].sort()) {
    if (!visited.has(id)) {
      layerMap.set(id, fallbackLayer);
      fallbackLayer = Math.min(fallbackLayer + 1, Math.max(1, Math.ceil(moduleIds.size / 2)));
    }
  }

  // Group by layer
  const layers = new Map<number, string[]>();
  for (const [id, layer] of layerMap.entries()) {
    if (!layers.has(layer)) layers.set(layer, []);
    layers.get(layer)!.push(id);
  }

  const sortedLayers = [...layers.keys()].sort((a, b) => a - b);
  const NODE_WIDTH = 228;
  const H_GAP = 56;
  const V_GAP = 188;

  // Sort nodes within each layer to reduce crossings (test modules edge-right, sorted by name)
  for (const layerIdx of sortedLayers) {
    const ids = layers.get(layerIdx)!;
    ids.sort((a, b) => {
      const aTest = a.includes("test_") || a.startsWith("tests.") ? 1 : 0;
      const bTest = b.includes("test_") || b.startsWith("tests.") ? 1 : 0;
      if (aTest !== bTest) return aTest - bTest;
      return a.localeCompare(b);
    });
  }

  // Place centered symmetrically per layer
  for (let rowIdx = 0; rowIdx < sortedLayers.length; rowIdx++) {
    const layerKey = sortedLayers[rowIdx];
    const ids = layers.get(layerKey)!;
    const totalRowWidth = ids.length * NODE_WIDTH + Math.max(0, ids.length - 1) * H_GAP;
    const startX = -totalRowWidth / 2;
    const y = rowIdx * V_GAP;

    ids.forEach((id, colIdx) => {
      positions.set(id, {
        id,
        x: Math.round(startX + colIdx * (NODE_WIDTH + H_GAP)),
        y: Math.round(y),
        layer: rowIdx,
      });
    });
  }

  return positions;
}
