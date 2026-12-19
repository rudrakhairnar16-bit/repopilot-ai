import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  analyzeRepo,
  getHistory,
  getImpact,
  getReport,
  getRisk,
  getTests,
  API_BASE,
  type Impact,
  type Module,
  type Risk,
} from "../api";

export const DEFAULT_SAMPLE_REPO = import.meta.env.PROD
  ? "sample-repo"
  : "C:/Users/Rudra/OneDrive/Desktop/RepoPilot AI/sample-repo";

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  line?: number;
}

export interface ModuleDetail extends Module {
  imports?: { module: string; line: number }[];
  functions?: { name: string; line: number; is_public: boolean }[];
  classes?: {
    name: string;
    line: number;
    is_public: boolean;
    methods?: { name: string; line: number; is_public: boolean }[];
  }[];
}

export interface AnalysisResult {
  analysisId?: string;
  modules: Record<string, ModuleDetail>;
  graph: {
    nodes: ModuleDetail[];
    edges: GraphEdge[];
  };
  file_count: number;
}

export interface TestsResult {
  existing: { module: string; test_file: string }[];
  generated: { module: string; scenarios: string[] }[];
  total_recommended: number;
}

export interface HistoryRecord extends AnalysisResult {
  id: string;
  createdAt: string;
  source: string;
}

export interface ToastItem {
  id: string;
  tone: "info" | "success" | "error";
  message: string;
}

interface RepoPilotContextValue {
  repoPath: string;
  setRepoPath: (v: string) => void;
  sourceLabel: string;
  analysis: AnalysisResult | null;
  modules: ModuleDetail[];
  edges: GraphEdge[];
  changedModule: string;
  setChangedModule: (m: string) => void;
  impact: Impact | null;
  risk: Risk | null;
  tests: TestsResult | null;
  report: any | null;
  hasRelatedTests: boolean;
  setHasRelatedTests: (v: boolean) => void;
  history: HistoryRecord[];
  backendOnline: boolean | null;
  loading: {
    analyze: boolean;
    insights: boolean;
    report: boolean;
    history: boolean;
  };
  error: string;
  clearError: () => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: string) => void;
  runAnalyzePath: (targetPath?: string) => Promise<AnalysisResult | null>;
  runAnalyzeZip: (file: File) => Promise<AnalysisResult | null>;
  runLoadSample: () => Promise<void>;
  runInsights: (
    moduleId?: string,
    options?: { path?: string; hasTests?: boolean },
  ) => Promise<void>;
  runGenerateReport: (moduleId?: string, pathOverride?: string) => Promise<any | null>;
  loadHistoryRecord: (record: HistoryRecord) => void;
  refreshHistory: () => Promise<void>;
}

const RepoPilotContext = createContext<RepoPilotContextValue | null>(null);

function normalizeSourceName(src: string): string {
  const parts = src.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts[parts.length - 1] || src;
}

function pickPreferredModule(modules: ModuleDetail[]): string {
  if (modules.length === 0) return "";
  const preferred =
    modules.find((m) => m.id === "pkg.math_utils") ||
    modules.find((m) => !m.id.includes("test_") && m.function_count > 0) ||
    modules[0];
  return preferred.id;
}

export function RepoPilotProvider({ children }: { children: React.ReactNode }) {
  const [repoPath, setRepoPath] = useState(DEFAULT_SAMPLE_REPO);
  const [sourceLabel, setSourceLabel] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [changedModule, setChangedModule] = useState("");
  const [impact, setImpact] = useState<Impact | null>(null);
  const [risk, setRisk] = useState<Risk | null>(null);
  const [tests, setTests] = useState<TestsResult | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [hasRelatedTests, setHasRelatedTests] = useState(false);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [loading, setLoading] = useState({
    analyze: false,
    insights: false,
    report: false,
    history: false,
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const clearError = useCallback(() => setError(""), []);

  const refreshHistory = useCallback(async () => {
    setLoading((l) => ({ ...l, history: true }));
    try {
      const res = await getHistory();
      setHistory(Array.isArray(res?.history) ? res.history : []);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    } finally {
      setLoading((l) => ({ ...l, history: false }));
    }
  }, []);

  const runInsights = useCallback(
    async (
      moduleId?: string,
      options?: { path?: string; hasTests?: boolean },
    ) => {
      const targetPath = (options?.path ?? repoPath).trim();
      const targetModule = (moduleId ?? changedModule).trim();
      const testsFlag = options?.hasTests ?? hasRelatedTests;
      if (!targetPath || !targetModule) return;

      setError("");
      setLoading((l) => ({ ...l, insights: true }));
      try {
        const [impRes, riskRes, testsRes] = await Promise.all([
          getImpact(targetPath, targetModule),
          getRisk(targetPath, targetModule, testsFlag),
          getTests(targetPath, targetModule),
        ]);
        setImpact(impRes);
        setRisk(riskRes);
        setTests(testsRes);
        setChangedModule(targetModule);
        setBackendOnline(true);
      } catch (err: any) {
        const msg = err?.message || "Failed to compute impact insights.";
        setError(msg);
        pushToast(msg, "error");
      } finally {
        setLoading((l) => ({ ...l, insights: false }));
      }
    },
    [repoPath, changedModule, hasRelatedTests, pushToast],
  );

  const runAnalyzePath = useCallback(
    async (targetPath?: string): Promise<AnalysisResult | null> => {
      const resolvedPath = (targetPath ?? repoPath).trim();
      if (!resolvedPath) {
        setError("Enter a local repository path first.");
        return null;
      }
      setError("");
      setLoading((l) => ({ ...l, analyze: true }));
      try {
        const res: AnalysisResult = await analyzeRepo(resolvedPath);
        setAnalysis(res);
        setRepoPath(resolvedPath);
        setSourceLabel(normalizeSourceName(resolvedPath));
        setBackendOnline(true);

        const modList = Object.values(res.modules ?? {});
        const chosen = pickPreferredModule(modList);
        setChangedModule(chosen);
        setImpact(null);
        setRisk(null);
        setTests(null);
        setReport(null);

        pushToast(
          `Analyzed ${res.file_count} modules from ${normalizeSourceName(resolvedPath)}`,
          "success",
        );

        await refreshHistory();
        if (chosen) {
          void runInsights(chosen, { path: resolvedPath, hasTests: false });
        }
        return res;
      } catch (err: any) {
        const msg = err?.message || "Repository analysis failed.";
        setError(msg);
        pushToast(msg, "error");
        return null;
      } finally {
        setLoading((l) => ({ ...l, analyze: false }));
      }
    },
    [repoPath, pushToast, refreshHistory, runInsights],
  );

  const runAnalyzeZip = useCallback(
    async (file: File): Promise<AnalysisResult | null> => {
      setError("");
      setLoading((l) => ({ ...l, analyze: true }));
      try {
        const formData = new FormData();
        formData.append("zip", file);
        const response = await fetch(`${API_BASE}/api/analyze`, {
          method: "POST",
          body: formData,
        });
        if (!response.ok) {
          const text = await response.text().catch(() => "");
          throw new Error(text || `ZIP analysis failed (${response.status})`);
        }
        const res: AnalysisResult = await response.json();
        setAnalysis(res);
        setSourceLabel(file.name);
        setBackendOnline(true);

        const modList = Object.values(res.modules ?? {});
        const chosen = pickPreferredModule(modList);
        setChangedModule(chosen);

        // Prefer explicit extracted_path from cloud adapter, else derive from module path
        const firstMod = modList[0];
        if ((res as any).extracted_path) {
          const ep = String((res as any).extracted_path);
          setRepoPath(ep);
          if (chosen) {
            void runInsights(chosen, { path: ep, hasTests: false });
          }
        } else if (firstMod?.file && firstMod?.rel_path) {
          const normFile = firstMod.file.replace(/\\/g, "/");
          const normRel = firstMod.rel_path.replace(/\\/g, "/");
          if (normFile.endsWith(normRel)) {
            const extractedRoot = normFile.slice(0, normFile.length - normRel.length).replace(/\/$/, "");
            setRepoPath(extractedRoot);
            if (chosen) {
              void runInsights(chosen, { path: extractedRoot, hasTests: false });
            }
          }
        }

        pushToast(`Analyzed ${res.file_count} modules from ${file.name}`, "success");
        await refreshHistory();
        return res;
      } catch (err: any) {
        const msg = err?.message || "ZIP analysis failed.";
        setError(msg);
        pushToast(msg, "error");
        return null;
      } finally {
        setLoading((l) => ({ ...l, analyze: false }));
      }
    },
    [pushToast, refreshHistory, runInsights],
  );

  const runLoadSample = useCallback(async () => {
    await runAnalyzePath(DEFAULT_SAMPLE_REPO);
  }, [runAnalyzePath]);

  const runGenerateReport = useCallback(
    async (moduleId?: string, pathOverride?: string) => {
      const targetPath = (pathOverride ?? repoPath).trim();
      const targetModule = (moduleId ?? changedModule).trim();
      if (!targetPath || !targetModule) {
        setError("Repository path and changed module are required to generate a report.");
        return null;
      }
      setError("");
      setLoading((l) => ({ ...l, report: true }));
      try {
        const data = await getReport(targetPath, targetModule);
        setReport(data);
        pushToast(`Report ready for ${targetModule}`, "success");
        return data;
      } catch (err: any) {
        const msg = err?.message || "Report generation failed.";
        setError(msg);
        pushToast(msg, "error");
        return null;
      } finally {
        setLoading((l) => ({ ...l, report: false }));
      }
    },
    [repoPath, changedModule, pushToast],
  );

  const loadHistoryRecord = useCallback(
    (record: HistoryRecord) => {
      setAnalysis(record);
      setRepoPath(record.source);
      setSourceLabel(normalizeSourceName(record.source));
      const modList = Object.values(record.modules ?? {});
      const chosen = pickPreferredModule(modList);
      setChangedModule(chosen);
      setReport(null);
      if (chosen) {
        void runInsights(chosen, { path: record.source, hasTests: hasRelatedTests });
      }
      pushToast(`Loaded ${normalizeSourceName(record.source)}`, "info");
    },
    [runInsights, hasRelatedTests, pushToast],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const health = await fetch(`${API_BASE}/api/health`);
        if (!active) return;
        setBackendOnline(health.ok);
        if (health.ok) {
          const histRes = await getHistory();
          if (!active) return;
          const items: HistoryRecord[] = Array.isArray(histRes?.history) ? histRes.history : [];
          setHistory(items);
          // Hydrate the most recent analyzed repo automatically so the app opens rich & alive
          if (items.length > 0) {
            const latest = items[0];
            setAnalysis(latest);
            setRepoPath(latest.source);
            setSourceLabel(normalizeSourceName(latest.source));
            const modList = Object.values(latest.modules ?? {});
            const chosen = pickPreferredModule(modList);
            if (chosen) {
              setChangedModule(chosen);
              const [impRes, riskRes, testsRes] = await Promise.all([
                getImpact(latest.source, chosen),
                getRisk(latest.source, chosen, false),
                getTests(latest.source, chosen),
              ]).catch(() => [null, null, null]);
              if (!active) return;
              if (impRes) setImpact(impRes);
              if (riskRes) setRisk(riskRes);
              if (testsRes) setTests(testsRes);
            }
          }
        }
      } catch {
        if (active) setBackendOnline(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const modules: ModuleDetail[] = analysis ? Object.values(analysis.modules ?? {}) : [];
  const edges: GraphEdge[] = analysis?.graph?.edges ?? [];

  return (
    <RepoPilotContext.Provider
      value={{
        repoPath,
        setRepoPath,
        sourceLabel,
        analysis,
        modules,
        edges,
        changedModule,
        setChangedModule,
        impact,
        risk,
        tests,
        report,
        hasRelatedTests,
        setHasRelatedTests,
        history,
        backendOnline,
        loading,
        error,
        clearError,
        toasts,
        pushToast,
        dismissToast,
        runAnalyzePath,
        runAnalyzeZip,
        runLoadSample,
        runInsights,
        runGenerateReport,
        loadHistoryRecord,
        refreshHistory,
      }}
    >
      {children}
    </RepoPilotContext.Provider>
  );
}

export function useRepoPilot() {
  const ctx = useContext(RepoPilotContext);
  if (!ctx) throw new Error("useRepoPilot must be used inside RepoPilotProvider");
  return ctx;
}
