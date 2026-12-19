import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowRight,
  FolderSearch,
  GitBranch,
  ShieldAlert,
  FlaskConical,
  Clock,
  FileCode2,
  Loader2,
  Play,
} from "lucide-react";
import { useRepoPilot } from "../context/RepoPilotContext";
import { useSafeMotion } from "../hooks/use-safe-motion";
import { motionTokens, springs } from "../lib/motion-tokens";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  StatusDot,
} from "../components/ui";
import { RiskGauge, HistorySparkArea, getRiskBand } from "../components/RiskCharts";
import DependencyGraph from "../components/DependencyGraph";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: motionTokens.stagger.normal,
    },
  },
};

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function Overview() {
  const navigate = useNavigate();
  const safe = useSafeMotion();
  const {
    analysis,
    modules,
    edges,
    changedModule,
    impact,
    risk,
    tests,
    history,
    loading,
    runLoadSample,
    loadHistoryRecord,
  } = useRepoPilot();

  const affectedDepths = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of impact?.affected ?? []) {
      map[a.module] = a.depth;
    }
    return map;
  }, [impact]);

  const riskBand = getRiskBand(risk?.score ?? null);
  const directCount = (impact?.affected ?? []).filter((a) => a.kind === "direct").length;
  const transitiveCount = (impact?.affected ?? []).filter((a) => a.kind === "transitive").length;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Page header */}
      <motion.div
        variants={safe.item}
        transition={springs.gentle}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-white">
            Repository overview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect module dependencies, blast radius, change risk, and recommended regression tests.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {!analysis && (
            <Button
              variant="outline"
              onClick={() => void runLoadSample()}
              disabled={loading.analyze}
            >
              {loading.analyze ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Play size={13} strokeWidth={2} />
              )}
              Load sample
            </Button>
          )}
          <Button variant="primary" onClick={() => navigate("/analyze")}>
            <FolderSearch size={15} strokeWidth={1.75} />
            Analyze repository
          </Button>
        </div>
      </motion.div>

      {/* Primary KPI strip */}
      <motion.div
        variants={safe.item}
        transition={springs.gentle}
        className="grid gap-3 sm:gap-4 grid-cols-2 xl:grid-cols-4"
      >
        <Card>
          <div className="p-4 sm:p-5 flex flex-col gap-1.5 sm:gap-2">
            <span className="text-xs text-slate-400">Analyses recorded</span>
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              {history.length}
            </span>
            <span className="text-[11px] text-slate-400">
              {analysis ? "Latest hydrated" : "Run an analysis"}
            </span>
          </div>
        </Card>

        <Card>
          <div className="p-4 sm:p-5 flex flex-col gap-1.5 sm:gap-2">
            <span className="text-xs text-slate-400">Modules in graph</span>
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              {modules.length}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {edges.length} AST import edges
            </span>
          </div>
        </Card>

        <Card>
          <div className="p-4 sm:p-5 flex flex-col gap-1.5 sm:gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Risk score</span>
              <Badge variant={riskBand.badge}>{riskBand.label}</Badge>
            </div>
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              {risk ? `${risk.score}` : "--"}
              <span className="text-xs sm:text-sm font-normal text-slate-400 ml-1">/ 100</span>
            </span>
            <span className="text-[11px] text-slate-400 truncate font-mono">
              {changedModule || "No module"}
            </span>
          </div>
        </Card>

        <Card>
          <div className="p-4 sm:p-5 flex flex-col gap-1.5 sm:gap-2">
            <span className="text-xs text-slate-400">Affected modules</span>
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              {impact ? impact.total_affected : 0}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {directCount} direct · {transitiveCount} transitive
            </span>
          </div>
        </Card>
      </motion.div>

      {/* Main focal area: Live Graph Preview + Risk Gauge */}
      <motion.div
        variants={safe.item}
        transition={springs.gentle}
        className="grid gap-5 xl:grid-cols-12"
      >
        <Card elevated className="xl:col-span-8 flex flex-col">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Dependency topology</CardTitle>
              <CardDescription>
                Live reverse-dependency preview for{" "}
                <span className="font-mono text-slate-200">
                  {changedModule || "selected repository"}
                </span>
                .
              </CardDescription>
            </div>
            <Link
              to="/impact"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors shrink-0"
            >
              Open graph <ArrowRight size={13} strokeWidth={1.75} />
            </Link>
          </CardHeader>
          <div className="flex-1 min-h-[430px] border-t border-white/[0.07]">
            {modules.length === 0 ? (
              <div className="h-[430px] flex flex-col items-center justify-center px-6 text-center">
                <GitBranch size={32} strokeWidth={1.5} className="text-slate-500 mb-3" />
                <p className="text-sm font-medium text-slate-200">No graph loaded yet</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Load the built-in Python sample repository or analyze a local folder or ZIP archive.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-5"
                  onClick={() => void runLoadSample()}
                  disabled={loading.analyze}
                >
                  Load sample repository
                </Button>
              </div>
            ) : (
              <div className="h-[430px]">
                <DependencyGraph
                  modules={modules}
                  edges={edges}
                  changedModule={changedModule}
                  affectedDepths={affectedDepths}
                  compact
                  onSelectModule={() => navigate("/impact")}
                />
              </div>
            )}
          </div>
        </Card>

        <Card elevated className="xl:col-span-4 flex flex-col">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Risk snapshot</CardTitle>
              <CardDescription>Transparent heuristic breakdown.</CardDescription>
            </div>
            <Link
              to="/risk"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors"
            >
              Details <ArrowRight size={13} strokeWidth={1.75} />
            </Link>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-between gap-4">
            <div className="py-2">
              <RiskGauge score={risk?.score ?? null} size={184} />
            </div>

            {risk ? (
              <div className="w-full space-y-2.5 border-t border-white/[0.08] pt-4">
                {risk.factors.slice(0, 4).map((f) => {
                  const ratio = f.max > 0 ? Math.min(1, f.score / f.max) : 0;
                  const pct = Math.round(ratio * 100);
                  const barTone =
                    pct >= 70
                      ? "from-rose-400 to-rose-500"
                      : pct >= 40
                      ? "from-amber-400 to-amber-500"
                      : pct > 0
                      ? "from-sky-400 to-blue-500"
                      : "from-emerald-400 to-emerald-500";
                  return (
                    <div key={f.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{f.name}</span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {f.score} / {f.max}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className={`h-full origin-left rounded-full bg-gradient-to-r ${barTone} transition-transform duration-500`}
                          style={{ transform: `scaleX(${ratio})` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center">
                Analyze a repository to calculate the five heuristic risk factors.
              </p>
            )}

            <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
              <Link
                to="/tests"
                className="liquid-glass-subtle rounded-xl px-3 py-2.5 flex items-center gap-2 text-xs text-slate-200 hover:bg-white/[0.08] transition-colors"
              >
                <FlaskConical size={14} strokeWidth={1.75} className="text-emerald-300 shrink-0" />
                <span className="truncate tabular-nums">
                  {tests?.total_recommended ?? 0} tests
                </span>
              </Link>
              <Link
                to="/reports"
                className="liquid-glass-subtle rounded-xl px-3 py-2.5 flex items-center gap-2 text-xs text-slate-200 hover:bg-white/[0.08] transition-colors"
              >
                <ShieldAlert size={14} strokeWidth={1.75} className="text-amber-300 shrink-0" />
                <span className="truncate">Export report</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Bottom row: Analysis History Chart + Recent Runs List */}
      <motion.div
        variants={safe.item}
        transition={springs.gentle}
        className="grid gap-5 xl:grid-cols-12"
      >
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Analysis history trend</CardTitle>
            <CardDescription>Modules and import edges recorded across recent runs.</CardDescription>
          </CardHeader>
          <CardContent>
            <HistorySparkArea history={history} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent runs</CardTitle>
              <CardDescription>Click a run to load it into the workspace.</CardDescription>
            </div>
            <Clock size={15} strokeWidth={1.75} className="text-slate-400" />
          </CardHeader>
          <CardContent className="space-y-2">
            {history.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                History appears here after your first analysis.
              </p>
            ) : (
              history.slice(0, 5).map((item, idx) => {
                const name = item.source.replace(/\\/g, "/").split("/").pop() || item.source;
                const isCurrent = analysis?.analysisId ? analysis.analysisId === item.id : idx === 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => loadHistoryRecord(item)}
                    className="w-full text-left flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 hover:bg-white/[0.08] hover:border-white/[0.16] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileCode2 size={14} strokeWidth={1.75} className="text-sky-300 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-slate-100 truncate">
                          {name}
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {item.file_count} modules · {item.graph?.edges?.length ?? 0} edges
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isCurrent && <StatusDot tone="emerald" />}
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatTime(item.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
