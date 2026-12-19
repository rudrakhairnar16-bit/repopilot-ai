import { motion } from "motion/react";
import { ShieldAlert, Loader2, RefreshCw, Play, ArrowRight } from "lucide-react";
import { useRepoPilot } from "../context/RepoPilotContext";
import { useSafeMotion } from "../hooks/use-safe-motion";
import { springs } from "../lib/motion-tokens";
import { RiskGauge, RiskFactorsChart, getRiskBand } from "../components/RiskCharts";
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
import { cn } from "../lib/utils";

export default function Risk() {
  const safe = useSafeMotion();
  const {
    modules,
    changedModule,
    impact,
    risk,
    hasRelatedTests,
    setHasRelatedTests,
    loading,
    runInsights,
    runLoadSample,
    error,
  } = useRepoPilot();

  const band = getRiskBand(risk?.score ?? null);

  const handleToggleTests = (next: boolean) => {
    setHasRelatedTests(next);
    if (changedModule) {
      void runInsights(changedModule, { hasTests: next });
    }
  };

  return (
    <motion.div
      initial={safe.page.initial}
      animate={safe.page.animate}
      transition={springs.gentle}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-white">
            Risk intelligence
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Transparent 0–100 heuristic score broken down into five auditable factors.
          </p>
        </div>
        {risk && <Badge variant={band.badge}>{band.label} risk · {risk.score} / 100</Badge>}
      </div>

      {modules.length === 0 ? (
        <Card elevated>
          <div className="py-20 px-6 flex flex-col items-center justify-center text-center">
            <ShieldAlert size={34} strokeWidth={1.5} className="text-slate-500 mb-3" />
            <p className="text-sm font-medium text-slate-200">No risk data yet</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Load the sample repository or analyze your project to compute the transparent heuristic risk score.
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
        </Card>
      ) : (
        <>
          <div className="grid gap-5 xl:grid-cols-12">
            {/* Gauge + Chart */}
            <Card elevated className="xl:col-span-8">
              <CardHeader>
                <CardTitle>Score composition</CardTitle>
                <CardDescription>
                  {risk?.note ??
                    "Select a changed module to compute its weighted heuristic score."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-12 items-center">
                  <div className="md:col-span-5 flex flex-col items-center justify-center py-2">
                    <RiskGauge score={risk?.score ?? null} size={208} />
                    {changedModule && (
                      <span className="mt-2 font-mono text-xs text-sky-300">
                        {changedModule}
                      </span>
                    )}
                  </div>
                  <div className="md:col-span-7">
                    {risk ? (
                      <RiskFactorsChart risk={risk} />
                    ) : (
                      <p className="text-xs text-slate-400 text-center py-12">
                        Choose a target module on the right to visualize factor weights.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Controls */}
            <Card className="xl:col-span-4">
              <CardHeader>
                <CardTitle>Evaluation parameters</CardTitle>
                <CardDescription>Adjust the target module or test-coverage assumption.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="risk-module-select">Changed module</Label>
                  <select
                    id="risk-module-select"
                    value={changedModule}
                    onChange={(e) => void runInsights(e.target.value)}
                    className="liquid-glass-input h-10 w-full rounded-xl px-3 text-sm font-mono text-slate-100 cursor-pointer"
                  >
                    <option value="">Select a module...</option>
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id}
                      </option>
                    ))}
                  </select>
                </div>

                {/* iOS glass toggle switch */}
                <div className="liquid-glass-subtle rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-100">Related tests exist</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Removes the 15 pt missing-test penalty.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hasRelatedTests}
                    aria-label="Toggle related tests exist"
                    onClick={() => handleToggleTests(!hasRelatedTests)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70",
                      hasRelatedTests
                        ? "bg-emerald-500/75 border-emerald-300/40"
                        : "bg-slate-800/90 border-white/15",
                    )}
                  >
                    <motion.span
                      layout
                      transition={springs.glassPill}
                      className={cn(
                        "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm",
                        hasRelatedTests ? "translate-x-5.5" : "translate-x-0.5",
                      )}
                    />
                  </button>
                </div>

                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => void runInsights(changedModule)}
                  disabled={loading.insights || !changedModule}
                >
                  {loading.insights ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <RefreshCw size={14} strokeWidth={1.75} />
                  )}
                  Recalculate risk
                </Button>

                {error && (
                  <div className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2.5 text-xs text-rose-200">
                    {error}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Detailed Factor Breakdown */}
          {risk && (
            <div className="grid gap-5 xl:grid-cols-12">
              <Card className="xl:col-span-7">
                <CardHeader>
                  <CardTitle>Factor breakdown</CardTitle>
                  <CardDescription>Exact points contributed to the heuristic total.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {risk.factors.map((f) => {
                    const ratio = f.max > 0 ? Math.min(1, f.score / f.max) : 0;
                    const pct = Math.round(ratio * 100);
                    const barColor =
                      pct >= 70
                        ? "from-rose-400 to-rose-500"
                        : pct >= 40
                        ? "from-amber-400 to-amber-500"
                        : pct > 0
                        ? "from-sky-400 to-blue-500"
                        : "from-emerald-400 to-emerald-500";
                    return (
                      <div
                        key={f.name}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-100">
                            {f.name}
                          </span>
                          <span className="font-mono text-xs text-slate-200 tabular-nums">
                            {f.score} / {f.max} pts
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: ratio }}
                            transition={springs.gentle}
                            className={cn(
                              "h-full origin-left rounded-full bg-gradient-to-r",
                              barColor,
                            )}
                          />
                        </div>
                        <p className="text-[11.5px] text-slate-400 leading-relaxed">
                          {f.description}
                        </p>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card className="xl:col-span-5">
                <CardHeader>
                  <CardTitle>Impacted blast radius</CardTitle>
                  <CardDescription>
                    {impact?.total_affected ?? 0} module(s) downstream of{" "}
                    <span className="font-mono text-slate-200">{changedModule}</span>.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {!impact || impact.affected.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">
                      No downstream modules import this target.
                    </p>
                  ) : (
                    impact.affected.map((a) => (
                      <div
                        key={a.module}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-xs text-slate-100 truncate">
                            {a.module}
                          </div>
                          <div className="font-mono text-[10.5px] text-slate-400 truncate mt-0.5 flex items-center flex-wrap gap-x-1">
                            {a.path.map((step, idx) => (
                              <span key={`${a.module}-${step}-${idx}`} className="inline-flex items-center gap-1">
                                <span>{step}</span>
                                {idx < a.path.length - 1 && <ArrowRight size={9} />}
                              </span>
                            ))}
                          </div>
                        </div>
                        <Badge variant={a.kind === "direct" ? "rose" : "amber"}>
                          {a.kind} · d{a.depth}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
