import { z } from "zod";

export const API_BASE =
  import.meta.env.VITE_API_BASE ?? (import.meta.env.PROD ? "" : "http://localhost:4000");

export const ModuleSchema = z.object({
  id: z.string(),
  file: z.string(),
  rel_path: z.string(),
  syntax_error: z.string().nullable(),
  function_count: z.number(),
  class_count: z.number(),
  import_count: z.number(),
});

export const ImpactSchema = z.object({
  changed_module: z.string(),
  affected: z.array(
    z.object({
      module: z.string(),
      kind: z.enum(["direct", "transitive"]),
      depth: z.number(),
      path: z.array(z.string()),
    })
  ),
  total_affected: z.number(),
  max_depth: z.number(),
});

export const RiskFactorSchema = z.object({
  name: z.string(),
  score: z.number(),
  max: z.number(),
  value: z.union([z.number(), z.boolean()]),
  description: z.string(),
});

export const RiskSchema = z.object({
  score: z.number(),
  factors: z.array(RiskFactorSchema),
  breakdown: z.object({
    affected_modules: z.number(),
    dependency_depth: z.number(),
    public_interface_count: z.number(),
    has_related_tests: z.boolean(),
    has_syntax_error: z.boolean(),
  }),
  note: z.string(),
});

export type Module = z.infer<typeof ModuleSchema>;
export type Impact = z.infer<typeof ImpactSchema>;
export type Risk = z.infer<typeof RiskSchema>;

async function request(input: RequestInfo, init?: RequestInit) {
  const res = await fetch(input, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status})`);
  }
  return res.json();
}

export async function analyzeRepo(repoPath: string) {
  return request(`${API_BASE}/api/analyze-path`, {
    method: "POST",
    body: JSON.stringify({ repo_path: repoPath }),
  });
}

export async function getImpact(repoPath: string, changedModule: string) {
  return request(`${API_BASE}/api/impact`, {
    method: "POST",
    body: JSON.stringify({ repo_path: repoPath, changed_module: changedModule }),
  });
}

export async function getRisk(repoPath: string, changedModule: string, hasRelatedTests: boolean) {
  const res = await request(`${API_BASE}/api/risk`, {
    method: "POST",
    body: JSON.stringify({ repo_path: repoPath, changed_module: changedModule, has_related_tests: hasRelatedTests }),
  });
  return res.risk;
}

export async function getTests(repoPath: string, changedModule: string) {
  const res = await request(`${API_BASE}/api/tests`, {
    method: "POST",
    body: JSON.stringify({ repo_path: repoPath, changed_module: changedModule }),
  });
  return res.tests;
}

export async function getReport(repoPath: string, changedModule: string) {
  return request(`${API_BASE}/api/report`, {
    method: "POST",
    body: JSON.stringify({ repo_path: repoPath, changed_module: changedModule }),
  });
}

export async function getHistory() {
  return request(`${API_BASE}/api/history`);
}
