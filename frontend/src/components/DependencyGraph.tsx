import { useEffect, useMemo } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Controls,
  Background,
  BackgroundVariant,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AlertCircle, FileCode2, FlaskConical, Crosshair } from "lucide-react";
import { cn } from "../lib/utils";
import { computeLayeredLayout, type RawEdge } from "../lib/graph-layout";
import type { ModuleDetail } from "../context/RepoPilotContext";

interface GraphNodeData extends Record<string, unknown> {
  moduleId: string;
  relPath: string;
  importCount: number;
  functionCount: number;
  classCount: number;
  syntaxError: string | null;
  isChanged: boolean;
  isAffected: boolean;
  isSelected: boolean;
  depth: number;
  isTest: boolean;
}

type ModuleFlowNode = Node<GraphNodeData, "moduleNode">;

function ModuleNode({ data }: NodeProps<ModuleFlowNode>) {
  const {
    moduleId,
    relPath,
    importCount,
    functionCount,
    classCount,
    syntaxError,
    isChanged,
    isAffected,
    isSelected,
    depth,
    isTest,
  } = data;

  const isDirect = isAffected && depth === 1;
  const isTransitive = isAffected && depth >= 2;

  const toneStyle = isChanged
    ? "border-sky-400/75 bg-sky-500/[0.16] shadow-[0_14px_38px_-12px_rgba(56,189,248,0.5),0_1px_0_0_rgba(255,255,255,0.28)_inset]"
    : isDirect
    ? "border-rose-400/70 bg-rose-500/[0.14] shadow-[0_14px_36px_-12px_rgba(244,63,94,0.42),0_1px_0_0_rgba(255,255,255,0.22)_inset]"
    : isTransitive
    ? "border-amber-400/65 bg-amber-500/[0.12] shadow-[0_14px_36px_-12px_rgba(245,158,11,0.34),0_1px_0_0_rgba(255,255,255,0.2)_inset]"
    : isSelected
    ? "border-white/40 bg-white/[0.12] shadow-[0_14px_36px_-12px_rgba(0,0,0,0.65),0_1px_0_0_rgba(255,255,255,0.28)_inset]"
    : "border-white/[0.15] bg-slate-900/70 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6),0_1px_0_0_rgba(255,255,255,0.16)_inset]";

  const statusLabel = isChanged
    ? "Changed"
    : isDirect
    ? "Direct · d1"
    : isTransitive
    ? `Transitive · d${depth}`
    : isTest
    ? "Test"
    : null;

  const statusTextTone = isChanged
    ? "text-sky-200 bg-sky-500/20 border-sky-400/35"
    : isDirect
    ? "text-rose-200 bg-rose-500/20 border-rose-400/35"
    : isTransitive
    ? "text-amber-200 bg-amber-500/20 border-amber-400/35"
    : "text-emerald-200 bg-emerald-500/16 border-emerald-400/30";

  const dotTone = isChanged
    ? "bg-sky-400"
    : isDirect
    ? "bg-rose-400"
    : isTransitive
    ? "bg-amber-400"
    : isTest
    ? "bg-emerald-400"
    : "bg-slate-400";

  const Icon = isChanged ? Crosshair : isTest ? FlaskConical : FileCode2;
  const fileName = relPath.replace(/\\/g, "/").split("/").pop() || relPath;

  return (
    <div
      className={cn(
        "w-[228px] rounded-2xl border backdrop-blur-xl px-4 py-3.5 transition-[border-color,background-color,box-shadow] duration-150 hover:border-white/35 cursor-pointer",
        toneStyle,
      )}
    >
      <Handle type="target" position={Position.Top} id="top" />
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon
            size={14}
            strokeWidth={1.75}
            className={cn(
              "shrink-0",
              isChanged
                ? "text-sky-300"
                : isDirect
                ? "text-rose-300"
                : isTransitive
                ? "text-amber-300"
                : isTest
                ? "text-emerald-300"
                : "text-slate-300",
            )}
          />
          <span className="font-mono text-[12.5px] font-medium text-white truncate">
            {moduleId}
          </span>
        </div>
        <span className={cn("mt-1.5 h-2 w-2 rounded-full shrink-0", dotTone)} />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
        <span>
          {functionCount} fn · {classCount} cls · {importCount} imp
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
        <span className="font-mono text-[10.5px] text-slate-400 truncate">
          {fileName}
        </span>
        {statusLabel && (
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap",
              statusTextTone,
            )}
          >
            {statusLabel}
          </span>
        )}
      </div>

      {syntaxError && (
        <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-rose-500/15 border border-rose-400/30 px-2 py-1 text-[10.5px] text-rose-200">
          <AlertCircle size={11} strokeWidth={1.75} className="shrink-0" />
          <span className="truncate" title={syntaxError}>
            {syntaxError}
          </span>
        </div>
      )}
      <Handle type="source" position={Position.Bottom} id="bottom" />
    </div>
  );
}

const nodeTypes = {
  moduleNode: ModuleNode,
};

function FlowInner({
  modules,
  edges,
  changedModule,
  affectedDepths,
  selectedModuleId,
  onSelectModule,
  compact,
}: {
  modules: ModuleDetail[];
  edges: RawEdge[];
  changedModule: string;
  affectedDepths: Record<string, number>;
  selectedModuleId?: string;
  onSelectModule?: (id: string) => void;
  compact: boolean;
}) {
  const { fitView } = useReactFlow();

  const { initialNodes, initialEdges } = useMemo(() => {
    const positions = computeLayeredLayout(modules, edges);
    const moduleIds = new Set(modules.map((m) => m.id));

    const flowNodes: ModuleFlowNode[] = modules.map((m) => {
      const pos = positions.get(m.id) ?? { x: 0, y: 0, layer: 0 };
      const depth = affectedDepths[m.id] ?? 0;
      const isTest =
        m.id.startsWith("tests.") ||
        m.id.split(".").pop()?.startsWith("test_") === true;
      return {
        id: m.id,
        type: "moduleNode",
        position: { x: pos.x, y: pos.y },
        data: {
          moduleId: m.id,
          relPath: m.rel_path,
          importCount: m.import_count,
          functionCount: m.function_count,
          classCount: m.class_count,
          syntaxError: m.syntax_error,
          isChanged: m.id === changedModule,
          isAffected: depth > 0,
          isSelected: m.id === selectedModuleId,
          depth,
          isTest,
        },
      };
    });

    // Only keep edges between known internal repository modules
    const seen = new Set<string>();
    const flowEdges: Edge[] = [];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!moduleIds.has(e.source) || !moduleIds.has(e.target)) continue;
      const key = `${e.source}->${e.target}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const sourceDepth = affectedDepths[e.source] ?? 0;
      const targetIsChanged = e.target === changedModule;
      const targetDepth = affectedDepths[e.target] ?? 0;
      const isDirectImpactEdge = targetIsChanged && sourceDepth === 1;
      const isTransitiveImpactEdge =
        sourceDepth >= 2 && (targetDepth >= 1 || targetIsChanged);

      const stroke = isDirectImpactEdge
        ? "#fb7185"
        : isTransitiveImpactEdge
        ? "#fbbf24"
        : "rgba(148, 163, 184, 0.45)";

      flowEdges.push({
        id: e.id || `e-${i}-${key}`,
        source: e.source,
        target: e.target,
        type: "smoothstep",
        animated: isDirectImpactEdge || isTransitiveImpactEdge,
        style: {
          stroke,
          strokeWidth: isDirectImpactEdge || isTransitiveImpactEdge ? 2.4 : 1.5,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 16,
          height: 16,
        },
        label: e.line ? `L${e.line}` : undefined,
        labelStyle: {
          fill: isDirectImpactEdge
            ? "#fecdd3"
            : isTransitiveImpactEdge
            ? "#fde68a"
            : "#cbd5e1",
          fontSize: 10,
          fontFamily: "JetBrains Mono, monospace",
          fontWeight: 500,
        },
        labelBgStyle: {
          fill: "rgba(9, 14, 28, 0.9)",
          stroke: isDirectImpactEdge
            ? "rgba(251,113,133,0.4)"
            : isTransitiveImpactEdge
            ? "rgba(251,191,36,0.35)"
            : "rgba(255,255,255,0.12)",
          strokeWidth: 1,
        },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 6,
      });
    }

    return { initialNodes: flowNodes, initialEdges: flowEdges };
  }, [modules, edges, changedModule, affectedDepths, selectedModuleId]);

  const [nodes, setNodes, onNodesChange] = useNodesState<ModuleFlowNode>(initialNodes);
  const [flowEdges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);

  const fitPadding = compact ? 0.2 : 0.24;

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    const id = window.setTimeout(() => {
      fitView({ padding: fitPadding, duration: 240 });
    }, 60);
    return () => window.clearTimeout(id);
  }, [initialNodes, initialEdges, setNodes, setEdges, fitView, fitPadding]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={flowEdges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={(_event, node) => onSelectModule?.(node.id)}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: fitPadding }}
      minZoom={0.32}
      maxZoom={1.75}
      panOnScroll={!compact}
      zoomOnScroll={!compact}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={24}
        size={1.2}
        color="rgba(148, 163, 184, 0.16)"
      />
      {!compact && <Controls showInteractive={false} />}
      {!compact && (
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => {
            const d = n.data as GraphNodeData | undefined;
            if (d?.isChanged) return "#38bdf8";
            if (d?.isAffected && d.depth === 1) return "#fb7185";
            if (d?.isAffected) return "#fbbf24";
            if (d?.isTest) return "#34d399";
            return "#64748b";
          }}
          maskColor="rgba(4, 7, 15, 0.72)"
        />
      )}
    </ReactFlow>
  );
}

export function GraphLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-sky-400" />
        Changed
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-rose-400" />
        Direct (d1)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-amber-400" />
        Transitive (d2+)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        Test
      </span>
    </div>
  );
}

export default function DependencyGraph({
  modules,
  edges,
  changedModule,
  affectedDepths,
  selectedModuleId,
  onSelectModule,
  compact = false,
  className,
}: {
  modules: ModuleDetail[];
  edges: RawEdge[];
  changedModule: string;
  affectedDepths: Record<string, number>;
  selectedModuleId?: string;
  onSelectModule?: (id: string) => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative flex flex-col w-full h-full min-h-[340px]", className)}>
      <div className="px-4 py-2.5 border-b border-white/[0.07] bg-white/[0.015] flex items-center justify-between gap-3 shrink-0">
        <GraphLegend />
        <span className="hidden sm:inline font-mono text-[10.5px] text-slate-400">
          {compact ? "Click a node to inspect" : "Drag to pan · Scroll to zoom"}
        </span>
      </div>
      <div className="relative flex-1 min-h-0">
        <ReactFlowProvider>
          <FlowInner
            modules={modules}
            edges={edges}
            changedModule={changedModule}
            affectedDepths={affectedDepths}
            selectedModuleId={selectedModuleId}
            onSelectModule={onSelectModule}
            compact={compact}
          />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
