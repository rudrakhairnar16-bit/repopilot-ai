import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FlaskConical,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  Play,
  RefreshCw,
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
  Label,
} from "../components/ui";
import { cn } from "../lib/utils";

export default function Tests() {
  const safe = useSafeMotion();
  const {
    modules,
    changedModule,
    tests,
    loading,
    runInsights,
    runLoadSample,
    pushToast,
  } = useRepoPilot();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (mod: string) => {
    setOpenGroups((prev) => ({ ...prev, [mod]: !prev[mod] }));
  };

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    pushToast(`Copied ${label} to clipboard`, "success");
  };

  const existingCount = tests?.existing?.length ?? 0;
  const generatedCount = tests?.generated?.length ?? 0;
  const totalCount = tests?.total_recommended ?? 0;
  const coverageRatio = totalCount > 0 ? existingCount / totalCount : 0;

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
            Test planner
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Existing regression suites matched by convention alongside generated test scenarios for uncovered modules.
          </p>
        </div>
        {tests && (
          <Badge variant={existingCount > 0 ? "emerald" : "amber"}>
            {totalCount} recommended
          </Badge>
        )}
      </div>

      {modules.length === 0 ? (
        <Card elevated>
          <div className="py-20 px-6 flex flex-col items-center justify-center text-center">
            <FlaskConical size={34} strokeWidth={1.5} className="text-slate-500 mb-3" />
            <p className="text-sm font-medium text-slate-200">No test recommendations yet</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Load the sample repository to match existing unit tests and generate targeted scenarios.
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
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="xl:col-span-8 space-y-5">
            {/* Existing Tests */}
            <Card elevated>
              <CardHeader className="flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Existing test coverage</CardTitle>
                  <CardDescription>
                    Detected test files mapped to impacted modules.
                  </CardDescription>
                </div>
                <Badge variant="emerald">{existingCount} matched</Badge>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {existingCount === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No matching test files detected for the current impact set.
                  </p>
                ) : (
                  tests!.existing.map((item) => (
                    <div
                      key={item.module}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] px-4 py-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <CheckCircle2
                          size={15}
                          strokeWidth={1.75}
                          className="text-emerald-400 mt-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-medium text-white">
                            {item.module}
                          </div>
                          <div
                            className="font-mono text-[11px] text-slate-400 truncate max-w-[540px] mt-0.5"
                            title={item.test_file}
                          >
                            {item.test_file}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyText(item.test_file, "test file path")}
                      >
                        <Copy size={12} strokeWidth={1.75} />
                        Copy path
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Generated Scenarios */}
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Generated regression scenarios</CardTitle>
                  <CardDescription>
                    Actionable verification steps for impacted modules without matched tests.
                  </CardDescription>
                </div>
                <Badge variant="amber">{generatedCount} modules</Badge>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {generatedCount === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Every impacted module already has a matched test file.
                  </p>
                ) : (
                  tests!.generated.map((group) => {
                    const isOpen = openGroups[group.module] ?? true;
                    return (
                      <div
                        key={group.module}
                        className="rounded-xl border border-white/[0.1] bg-white/[0.025] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.module)}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
                            <span className="font-mono text-xs font-medium text-white truncate">
                              {group.module}
                            </span>
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {group.scenarios.length} checks
                            </span>
                          </div>
                          <ChevronDown
                            size={15}
                            strokeWidth={1.75}
                            className={cn(
                              "text-slate-400 transition-transform duration-200",
                              isOpen && "rotate-180",
                            )}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              key="content"
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: motionTokens.duration.fast }}
                              className="border-t border-white/[0.07] px-4 py-3 space-y-2"
                            >
                              {group.scenarios.map((scenario, idx) => (
                                <div
                                  key={`${group.module}-${idx}`}
                                  className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed"
                                >
                                  <span className="font-mono text-[10.5px] text-slate-500 mt-0.5 tabular-nums">
                                    0{idx + 1}
                                  </span>
                                  <span>{scenario}</span>
                                </div>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Controls & Coverage Summary */}
          <div className="xl:col-span-4 space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Target module</CardTitle>
                <CardDescription>Refresh recommendations for any module.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="tests-module-select">Changed module</Label>
                  <select
                    id="tests-module-select"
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
                  Refresh plan
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Coverage snapshot</CardTitle>
                <CardDescription>Share of impacted modules with existing test files.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-end justify-between">
                  <span className="font-mono text-3xl font-semibold text-white tabular-nums">
                    {Math.round(coverageRatio * 100)}%
                  </span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {existingCount} of {totalCount} covered
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: coverageRatio }}
                    transition={springs.gentle}
                    className="h-full origin-left rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </motion.div>
  );
}
