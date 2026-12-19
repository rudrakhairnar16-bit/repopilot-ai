import { motion } from "motion/react";
import {
  FileBarChart2,
  Download,
  Copy,
  Loader2,
  Play,
  FileCode2,
  AlertCircle,
} from "lucide-react";
import { useRepoPilot } from "../context/RepoPilotContext";
import { useSafeMotion } from "../hooks/use-safe-motion";
import { springs } from "../lib/motion-tokens";
import { buildReportHtml } from "../lib/report-html";
import { getRiskBand } from "../components/RiskCharts";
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

export default function Reports() {
  const safe = useSafeMotion();
  const {
    modules,
    changedModule,
    setChangedModule,
    report,
    loading,
    error,
    runGenerateReport,
    runLoadSample,
    pushToast,
  } = useRepoPilot();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGenerateReport(changedModule);
  };

  const downloadHtml = () => {
    if (!report) return;
    const html = buildReportHtml(report);
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `repopilot-report-${report.changed_module || "repo"}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast("HTML report downloaded", "success");
  };

  const copyJson = () => {
    if (!report) return;
    void navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    pushToast("Report JSON copied to clipboard", "success");
  };

  const reportScore = report?.risk?.risk?.score ?? null;
  const band = getRiskBand(reportScore);

  return (
    <motion.div
      initial={safe.page.initial}
      animate={safe.page.animate}
      transition={springs.gentle}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-white">
          Reports
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Export a self-contained HTML summary or structured JSON snapshot for code review and submission.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Controls */}
        <Card className="xl:col-span-4 h-fit">
          <CardHeader>
            <CardTitle>Generate report</CardTitle>
            <CardDescription>Bundles modules, impact paths, risk score, and tests.</CardDescription>
          </CardHeader>
          <CardContent>
            {modules.length === 0 ? (
              <div className="space-y-4 py-2">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Load a repository first so RepoPilot AI can assemble the analysis report.
                </p>
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => void runLoadSample()}
                  disabled={loading.analyze}
                >
                  <Play size={13} strokeWidth={2} />
                  Load sample repository
                </Button>
              </div>
            ) : (
              <form onSubmit={handleGenerate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="report-module-select">Changed module</Label>
                  <select
                    id="report-module-select"
                    value={changedModule}
                    onChange={(e) => setChangedModule(e.target.value)}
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
                  type="submit"
                  variant="primary"
                  disabled={loading.report || !changedModule}
                  className="w-full"
                >
                  {loading.report ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileBarChart2 size={15} strokeWidth={1.75} />
                      Generate report
                    </>
                  )}
                </Button>

                {report && (
                  <div className="space-y-2 pt-3 border-t border-white/[0.08]">
                    <Button
                      type="button"
                      variant="default"
                      className="w-full"
                      onClick={downloadHtml}
                    >
                      <Download size={14} strokeWidth={1.75} />
                      Download HTML report
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={copyJson}
                    >
                      <Copy size={14} strokeWidth={1.75} />
                      Copy JSON
                    </Button>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2.5 text-xs text-rose-200">
                    <AlertCircle size={14} strokeWidth={1.75} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
              </form>
            )}
          </CardContent>
        </Card>

        {/* Preview */}
        <Card elevated className="xl:col-span-8">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Report preview</CardTitle>
              <CardDescription>
                {report
                  ? `Generated ${new Date(report.generated_at).toLocaleString()}`
                  : "Generate a report to preview the structured export."}
              </CardDescription>
            </div>
            {report && <Badge variant={band.badge}>{band.label} risk</Badge>}
          </CardHeader>
          <CardContent>
            {!report ? (
              <div className="py-20 flex flex-col items-center justify-center text-center">
                <FileCode2 size={32} strokeWidth={1.5} className="text-slate-500 mb-3" />
                <p className="text-sm font-medium text-slate-200">No report generated yet</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Select a target module on the left and click Generate report to preview and export.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="liquid-glass-subtle rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-400">Modules</div>
                    <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                      {report.repository?.file_count ?? 0}
                    </div>
                  </div>
                  <div className="liquid-glass-subtle rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-400">Edges</div>
                    <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                      {report.repository?.graph?.edges?.length ?? 0}
                    </div>
                  </div>
                  <div className="liquid-glass-subtle rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-400">Risk score</div>
                    <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                      {reportScore ?? "--"}
                      <span className="text-xs font-normal text-slate-400 ml-1">/100</span>
                    </div>
                  </div>
                  <div className="liquid-glass-subtle rounded-xl p-3.5">
                    <div className="text-[11px] text-slate-400">Affected</div>
                    <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                      {report.impact?.total_affected ?? 0}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-400">Repository path</span>
                    <span className="font-mono text-slate-200 truncate max-w-[360px]">
                      {report.repo_path}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-400">Changed module</span>
                    <span className="font-mono text-sky-300">{report.changed_module}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-400">Existing tests matched</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {report.tests?.tests?.existing?.length ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-400">Generated scenarios</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {report.tests?.tests?.generated?.length ?? 0}
                    </span>
                  </div>
                </div>

                {(report.impact?.affected?.length ?? 0) > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-300">Impacted modules</div>
                    <div className="space-y-1.5">
                      {report.impact.affected.map((a: any) => (
                        <div
                          key={a.module}
                          className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2 text-xs"
                        >
                          <span className="font-mono text-slate-100">{a.module}</span>
                          <Badge variant={a.kind === "direct" ? "rose" : "amber"}>
                            {a.kind} · d{a.depth}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
