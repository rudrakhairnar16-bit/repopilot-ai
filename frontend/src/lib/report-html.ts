export function buildReportHtml(report: any): string {
  const esc = (s: any) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c]!,
    );

  const modules = report.repository?.modules ?? {};
  const edges = report.repository?.graph?.edges ?? [];
  const affected = report.impact?.affected ?? [];
  const factors = report.risk?.risk?.factors ?? [];
  const existing = report.tests?.tests?.existing ?? [];
  const generated = report.tests?.tests?.generated ?? [];
  const score = report.risk?.risk?.score ?? "--";

  const rows = Object.values(modules)
    .map(
      (m: any) =>
        `<tr><td class="mono">${esc(m.id)}</td><td class="mono muted">${esc(m.rel_path)}</td><td class="num">${m.function_count ?? 0}</td><td class="num">${m.class_count ?? 0}</td><td class="num">${m.import_count ?? 0}</td><td>${esc(m.syntax_error ?? "None")}</td></tr>`,
    )
    .join("");

  const edgeRows = edges
    .map(
      (e: any) =>
        `<tr><td class="mono">${esc(e.source)}</td><td class="mono">${esc(e.target)}</td><td class="mono muted">${esc(e.label ?? "")}</td><td class="num">${e.line ?? "-"}</td></tr>`,
    )
    .join("");

  const affectedRows = affected
    .map(
      (a: any) =>
        `<tr><td class="mono">${esc(a.module)}</td><td><span class="badge badge-${esc(a.kind)}">${esc(a.kind)}</span></td><td class="num">${a.depth}</td><td class="mono muted">${esc(a.path?.join(" -> ") ?? "")}</td></tr>`,
    )
    .join("");

  const factorRows = factors
    .map(
      (f: any) =>
        `<tr><td>${esc(f.name)}</td><td class="num">${f.score} / ${f.max}</td><td class="muted">${esc(f.description)}</td></tr>`,
    )
    .join("");

  const existingRows = existing
    .map(
      (e: any) =>
        `<tr><td class="mono">${esc(e.module)}</td><td class="mono muted">${esc(e.test_file ?? "")}</td></tr>`,
    )
    .join("");

  const generatedRows = generated
    .map(
      (g: any) =>
        `<tr><td class="mono">${esc(g.module)}</td><td><ul>${(g.scenarios ?? []).map((s: string) => `<li>${esc(s)}</li>`).join("")}</ul></td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>RepoPilot AI Report — ${esc(report.changed_module)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; background: #050811; color: #e2e8f0; margin: 0; padding: 36px 24px; line-height: 1.5; }
  .wrap { max-width: 980px; margin: 0 auto; }
  h1 { font-size: 26px; font-weight: 600; color: #f8fafc; margin: 0 0 6px; letter-spacing: -0.02em; }
  h2 { font-size: 14px; font-weight: 600; color: #cbd5e1; margin: 0 0 12px; }
  .meta { color: #94a3b8; font-size: 12px; margin-bottom: 24px; }
  .card { background: rgba(18, 25, 42, 0.72); border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 20px 24px; margin-bottom: 18px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 18px; }
  .kpi { background: rgba(18,25,42,0.72); border: 1px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 14px 16px; }
  .kpi-label { font-size: 11px; color: #94a3b8; }
  .kpi-val { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 24px; font-weight: 600; color: #f8fafc; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-bottom: 1px solid rgba(255,255,255,0.08); padding: 9px 10px; text-align: left; font-size: 13px; vertical-align: top; }
  th { color: #94a3b8; font-size: 11px; font-weight: 500; }
  .mono { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 12px; }
  .num { font-family: "JetBrains Mono", ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .muted { color: #94a3b8; }
  .badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 500; }
  .badge-direct { background: rgba(244,63,94,0.2); color: #fecdd3; border: 1px solid rgba(244,63,94,0.35); }
  .badge-transitive { background: rgba(245,158,11,0.2); color: #fde68a; border: 1px solid rgba(245,158,11,0.35); }
  ul { margin: 4px 0; padding-left: 18px; color: #cbd5e1; font-size: 12.5px; }
  .note { color: #94a3b8; font-size: 12px; margin-top: 20px; text-align: center; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>RepoPilot AI Analysis Report</h1>
    <div class="meta">Changed module: <span class="mono">${esc(report.changed_module)}</span> · Generated ${esc(report.generated_at)}</div>

    <div class="grid">
      <div class="kpi"><div class="kpi-label">Modules analyzed</div><div class="kpi-val">${report.repository?.file_count ?? 0}</div></div>
      <div class="kpi"><div class="kpi-label">Dependency edges</div><div class="kpi-val">${edges.length}</div></div>
      <div class="kpi"><div class="kpi-label">Risk score</div><div class="kpi-val">${esc(score)}/100</div></div>
      <div class="kpi"><div class="kpi-label">Affected modules</div><div class="kpi-val">${report.impact?.total_affected ?? 0}</div></div>
    </div>

    <div class="card">
      <h2>Change impact</h2>
      <table>
        <thead><tr><th>Module</th><th>Kind</th><th>Depth</th><th>Propagation path</th></tr></thead>
        <tbody>${affectedRows || `<tr><td colspan="4" class="muted">No affected modules.</td></tr>`}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>Risk factor breakdown</h2>
      <p class="muted" style="font-size:12px;margin:0 0 10px">${esc(report.risk?.risk?.note ?? "")}</p>
      <table>
        <thead><tr><th>Factor</th><th>Score</th><th>Description</th></tr></thead>
        <tbody>${factorRows}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>Modules</h2>
      <table>
        <thead><tr><th>Module</th><th>Path</th><th>Functions</th><th>Classes</th><th>Imports</th><th>Syntax error</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>Dependency edges</h2>
      <table>
        <thead><tr><th>Source</th><th>Target</th><th>Import</th><th>Line</th></tr></thead>
        <tbody>${edgeRows}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>Regression test recommendations</h2>
      ${existing.length ? `<table><thead><tr><th>Module</th><th>Existing test file</th></tr></thead><tbody>${existingRows}</tbody></table>` : `<p class="muted" style="font-size:12px">No existing tests detected.</p>`}
      ${generated.length ? `<table style="margin-top:12px"><thead><tr><th>Module</th><th>Suggested scenarios</th></tr></thead><tbody>${generatedRows}</tbody></table>` : ""}
    </div>

    <div class="note">Generated locally by RepoPilot AI · Deterministic Python AST analysis</div>
  </div>
</body>
</html>`;
}
