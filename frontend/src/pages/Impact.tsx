import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  GitBranch,
  Loader2,
  Crosshair,
  RefreshCw,
  ArrowRight,
  Code2,
  Play,
} from "lucide-react";
import { useRepoPilot } from "../context/RepoPilotContext";
import { useSafeMotion } from "../hooks/use-safe-motion";
import { springs } from "../lib/motion-tokens";
import DependencyGraph from "../components/DependencyGraph";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  Label,
} from "../components/ui";

export default function Impact() {
  const safe = useSafeMotion();
  const {
    modules,
    edges,
    changedModule,
    impact,
    loading,
    runInsights,
    runLoadSample,
    error,
  } = useRepoPilot();

  const [selectedNodeId, setSelectedNodeId] = useState<string>("");

  const affectedDepths = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of impact?.affected ?? []) {
      map[a.module] = a.depth;
    }
    return map;
  }, [impact]);

  const activeInspectId = selectedNodeId || changedModule || modules[0]?.id || "";
  const inspectedModule = modules.find((m) => m.id === activeInspectId) ?? null;

  const handleCompute = (modId: string) => {
    if (!modId) return;
    setSelectedNodeId(modId);
    void runInsights(modId);
  };

  return (
    <motion.div
      initial={safe.page.initial}
      animate={safe.page.animate}
      transition={springs.gentle}
      className="space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-white">
            Impact graph
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Click any module node to inspect symbols and trace its reverse-dependency blast radius.
          </p>
        </div>
        {modules.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="blue">{changedModule || "None selected"}</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void runInsights(changedModule)}
              disabled={loading.insights || !changedModule}
            >
              {loading.insights ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <RefreshCw size={13} strokeWidth={1.75} />
              )}
              Recompute
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Main Interactive Graph Canvas */}
        <Card elevated className="xl:col-span-8 flex flex-col">
          <div className="h-[420px] sm:h-[580px] w-full">
            {modules.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center px-6 text-center">
                <GitBranch size={34} strokeWidth={1.5} className="text-slate-500 mb-3" />
                <p className="text-sm font-medium text-slate-200">No repository analyzed yet</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Load the sample repository to explore an interactive dependency graph with live impact chains.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-5"
                  onClick={() => void runLoadSample()}
                  disabled={loading.analyze}
                >
                  <Play size={12} strokeWidth={2} />
                  Load sample repository
                </Button>
              </div>
            ) : (
              <DependencyGraph
                modules={modules}
                edges={edges}
                changedModule={changedModule}
                affectedDepths={affectedDepths}
                selectedModuleId={activeInspectId}
                onSelectModule={(id) => setSelectedNodeId(id)}
              />
            )}
          </div>
        </Card>

        {/* Right Inspector Panel */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Change target</CardTitle>
              <CardDescription>Select a module to simulate modifying it.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="impact-module-select">Changed module</Label>
                <select
                  id="impact-module-select"
                  value={changedModule}
                  onChange={(e) => handleCompute(e.target.value)}
                  disabled={modules.length === 0}
                  className="liquid-glass-input h-10 w-full rounded-xl px-3 text-sm font-mono text-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  <option value="">Select a module...</option>
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id}
                    </option>
                  ))}
                </select>
              </div>

              {impact && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="liquid-glass-subtle rounded-xl p-3">
                    <div className="text-[11px] text-slate-400">Affected</div>
                    <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                      {impact.total_affected}
                    </div>
                  </div>
                  <div className="liquid-glass-subtle rounded-xl p-3">
                    <div className="text-[11px] text-slate-400">Max depth</div>
                    <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                      {impact.max_depth}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}
            </CardContent>
          </Card>

          {inspectedModule && (
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-2">
                <div className="min-w-0">
                  <CardTitle className="font-mono text-sm truncate">
                    {inspectedModule.id}
                  </CardTitle>
                  <CardDescription className="font-mono text-[11px] truncate">
                    {inspectedModule.rel_path}
                  </CardDescription>
                </div>
                {inspectedModule.id !== changedModule && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCompute(inspectedModule.id)}
                  >
                    <Crosshair size={12} strokeWidth={1.75} />
                    Target
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-300 tabular-nums">
                  <Code2 size={13} strokeWidth={1.75} className="text-slate-400" />
                  {inspectedModule.function_count} functions · {inspectedModule.class_count} classes ·{" "}
                  {inspectedModule.import_count} imports
                </div>

                {inspectedModule.functions && inspectedModule.functions.length > 0 && (
                  <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Symbols
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectedModule.functions.slice(0, 10).map((fn) => (
                        <span
                          key={`${fn.name}-${fn.line}`}
                          className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-slate-200"
                        >
                          {fn.name}()
                          <span className="text-slate-500 ml-1">L{fn.line}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {inspectedModule.imports && inspectedModule.imports.length > 0 && (
                  <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
                    <div className="text-[11px] font-medium text-slate-400">Imports</div>
                    <div className="space-y-1">
                      {inspectedModule.imports.map((imp) => (
                        <div
                          key={`${imp.module}-${imp.line}`}
                          className="flex items-center justify-between text-xs font-mono text-slate-300"
                        >
                          <span className="truncate">{imp.module}</span>
                          <span className="text-[10.5px] text-slate-500">L{imp.line}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Reverse-dependency propagation chain */}
      {impact && impact.affected.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Propagation paths</CardTitle>
            <CardDescription>
              Reverse dependency chain showing how a change in{" "}
              <span className="font-mono text-slate-200">{impact.changed_module}</span> reaches downstream modules.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {impact.affected.map((item) => (
              <div
                key={item.module}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  {item.path.map((step, idx) => (
                    <span key={`${item.module}-${step}-${idx}`} className="inline-flex items-center gap-1.5">
                      <span
                        className={
                          idx === 0
                            ? "text-sky-300 font-medium"
                            : idx === item.path.length - 1
                            ? "text-white font-medium"
                            : "text-slate-400"
                        }
                      >
                        {step}
                      </span>
                      {idx < item.path.length - 1 && (
                        <ArrowRight size={11} strokeWidth={1.75} className="text-slate-500" />
                      )}
                    </span>
                  ))}
                </div>
                <Badge variant={item.kind === "direct" ? "rose" : "amber"}>
                  {item.kind} · d{item.depth}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
