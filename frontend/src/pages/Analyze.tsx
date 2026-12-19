import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Upload,
  FolderSearch,
  Loader2,
  Play,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  FileArchive,
} from "lucide-react";
import { useRepoPilot, DEFAULT_SAMPLE_REPO } from "../context/RepoPilotContext";
import { useSafeMotion } from "../hooks/use-safe-motion";
import { springs } from "../lib/motion-tokens";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Label,
  Badge,
  SegmentedControl,
} from "../components/ui";
import { cn } from "../lib/utils";

export default function Analyze() {
  const navigate = useNavigate();
  const safe = useSafeMotion();
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    repoPath,
    setRepoPath,
    analysis,
    modules,
    edges,
    loading,
    error,
    clearError,
    runAnalyzePath,
    runAnalyzeZip,
    runInsights,
  } = useRepoPilot();

  const [mode, setMode] = useState<"path" | "zip">("path");
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleLoadSample = () => {
    clearError();
    setRepoPath(DEFAULT_SAMPLE_REPO);
    setMode("path");
  };

  const handleSubmitPath = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAnalyzePath(repoPath);
  };

  const handleSubmitZip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipFile) return;
    await runAnalyzeZip(zipFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.toLowerCase().endsWith(".zip")) {
      setZipFile(file);
      clearError();
    }
  };

  const handleInspectModule = (modId: string) => {
    void runInsights(modId);
    navigate("/impact");
  };

  return (
    <motion.div
      initial={safe.page.initial}
      animate={safe.page.animate}
      transition={springs.gentle}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-white">
          Analyze repository
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Parse Python source files with stdlib AST to extract modules, symbols, and import edges. Code is never executed.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card elevated className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Source input</CardTitle>
            <CardDescription>Choose a local directory path or upload a ZIP archive.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <SegmentedControl
              layoutId="analyze-mode-pill"
              value={mode}
              onChange={(v) => {
                setMode(v);
                clearError();
              }}
              options={[
                { value: "path", label: "Local path" },
                { value: "zip", label: "ZIP archive" },
              ]}
            />

            {mode === "path" ? (
              <form onSubmit={handleSubmitPath} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="repo-path-input">Repository directory</Label>
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="text-[11px] font-medium text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
                    >
                      Use sample repo
                    </button>
                  </div>
                  <Input
                    id="repo-path-input"
                    value={repoPath}
                    onChange={(e) => setRepoPath(e.target.value)}
                    placeholder="C:/path/to/python-repo"
                    className="font-mono text-xs"
                  />
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Reads <span className="font-mono text-slate-300">.py</span> files statically using Python AST and NetworkX.
                  </p>
                </div>

                <Button type="submit" variant="primary" disabled={loading.analyze || !repoPath.trim()} className="w-full">
                  {loading.analyze ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Analyzing repository...
                    </>
                  ) : (
                    <>
                      <FolderSearch size={15} strokeWidth={1.75} />
                      Run AST analysis
                    </>
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleSubmitZip} className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                  className={cn(
                    "rounded-2xl border border-dashed p-7 text-center transition-colors cursor-pointer",
                    dragOver
                      ? "border-sky-400/70 bg-sky-500/12"
                      : "border-white/20 bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.05]",
                  )}
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".zip"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setZipFile(f);
                      if (f) clearError();
                    }}
                  />
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.07] border border-white/[0.12]">
                    {zipFile ? (
                      <FileArchive size={20} strokeWidth={1.75} className="text-sky-300" />
                    ) : (
                      <Upload size={20} strokeWidth={1.75} className="text-slate-300" />
                    )}
                  </div>
                  {zipFile ? (
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-white truncate">{zipFile.name}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {(zipFile.size / 1024).toFixed(1)} KB · Click to replace
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-100">Drop a ZIP archive here</p>
                      <p className="text-[11px] text-slate-400">
                        Or click to browse. Max 50 MB, 2000 files.
                      </p>
                    </div>
                  )}
                </div>

                <Button type="submit" variant="primary" disabled={loading.analyze || !zipFile} className="w-full">
                  {loading.analyze ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Validating & analyzing...
                    </>
                  ) : (
                    <>
                      <Upload size={15} strokeWidth={1.75} />
                      Analyze ZIP archive
                    </>
                  )}
                </Button>
              </form>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-3 text-xs text-rose-200">
                <AlertCircle size={15} strokeWidth={1.75} className="shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Discovered modules</CardTitle>
              <CardDescription>
                {analysis
                  ? `${analysis.file_count} Python modules and ${edges.length} import edges.`
                  : "Run an analysis to inspect parsed modules and symbols."}
              </CardDescription>
            </div>
            {analysis && (
              <Badge variant="emerald">
                <CheckCircle2 size={12} strokeWidth={2} />
                Ready
              </Badge>
            )}
          </CardHeader>
          <CardContent className="flex-1 flex flex-col">
            {!analysis ? (
              <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-center px-4">
                <FolderSearch size={32} strokeWidth={1.5} className="text-slate-500 mb-3" />
                <p className="text-sm font-medium text-slate-200">No analysis results yet</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Enter a local path or load the sample repository to inspect its AST structure.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-5"
                  onClick={() => void runAnalyzePath(DEFAULT_SAMPLE_REPO)}
                  disabled={loading.analyze}
                >
                  <Play size={12} strokeWidth={2} />
                  Run on sample repo
                </Button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-4">
                <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[11px] font-medium text-slate-400">
                        <th className="py-2.5 px-3.5">Module</th>
                        <th className="py-2.5 px-3 text-right">Functions</th>
                        <th className="py-2.5 px-3 text-right">Classes</th>
                        <th className="py-2.5 px-3 text-right">Imports</th>
                        <th className="py-2.5 px-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-xs">
                      {modules.map((m) => (
                        <tr
                          key={m.id}
                          className="hover:bg-white/[0.04] transition-colors"
                        >
                          <td className="py-2.5 px-3.5">
                            <div className="font-mono text-slate-100">{m.id}</div>
                            <div className="font-mono text-[10.5px] text-slate-400 truncate max-w-[260px]">
                              {m.rel_path}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-300 tabular-nums">
                            {m.function_count}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-300 tabular-nums">
                            {m.class_count}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-300 tabular-nums">
                            {m.import_count}
                          </td>
                          <td className="py-2.5 px-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleInspectModule(m.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
                            >
                              Trace <ArrowRight size={12} strokeWidth={1.75} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
                  <Button variant="outline" size="sm" onClick={() => navigate("/impact")}>
                    Open impact graph
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigate("/risk")}>
                    View risk score
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigate("/tests")}>
                    Plan tests
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
