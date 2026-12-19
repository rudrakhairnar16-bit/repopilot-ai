const { spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const path = require("path");

const ANALYZER_PORT = process.env.ANALYZER_PORT || "8000";
const BASE = `http://127.0.0.1:${ANALYZER_PORT}`;

let analyzerProc = null;
let started = false;

function jsonGet(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(`${BASE}${urlPath}`, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Bad JSON from ${urlPath}: ${data.slice(0, 200)}`));
        }
      });
    }).on("error", reject);
  });
}

function jsonPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body || {});
    const req = http.request(
      `${BASE}${urlPath}`,
      { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) } },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, body: { error: data.slice(0, 200) } });
          }
        });
      }
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

function waitForHealth(retries = 30, delayMs = 500) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    function tryOnce() {
      attempts++;
      jsonGet("/health")
        .then(() => resolve())
        .catch(() => {
          if (attempts >= retries) reject(new Error("Analyzer service did not become healthy."));
          else setTimeout(tryOnce, delayMs);
        });
    }
    tryOnce();
  });
}

let startingPromise = null;

function startAnalyzer() {
  if (started) return;
  // Project .venv is two levels up from backend/services/.
  const repoRoot = path.join(__dirname, "..", "..");
  const python = path.join(repoRoot, ".venv", "Scripts", "python.exe");
  const pyExists = fs.existsSync(python);
  const cmd = pyExists ? python : "python";
  analyzerProc = spawn(cmd, ["-m", "analyzer"], {
    cwd: repoRoot,
    stdio: ["ignore", "pipe", "pipe"],
    detached: false,
  });
  analyzerProc.stdout.on("data", () => {});
  analyzerProc.stderr.on("data", (chunk) => {
    const text = String(chunk).trim();
    if (text && !text.includes("INFO:") && !text.includes("Uvicorn running")) {
      console.warn("[analyzer]", text);
    }
  });
  analyzerProc.on("close", () => {
    started = false;
    startingPromise = null;
  });
  started = true;
  startingPromise = waitForHealth().catch((e) => {
    console.warn("Analyzer start warning:", e.message);
    startingPromise = null;
  });
}

function stopAnalyzer() {
  if (analyzerProc) {
    try {
      analyzerProc.kill();
    } catch (_) {}
    analyzerProc = null;
  }
  started = false;
}

async function analyzeRepository(repoRoot) {
  startAnalyzer();
  await waitForHealth();
  const res = await jsonPost("/analyze", { repo_path: repoRoot });
  if (res.status !== 200 || res.body.error) {
    throw new Error(res.body.error || `Analyzer returned ${res.status}`);
  }
  return res.body;
}

async function impact(repoRoot, changedModule) {
  startAnalyzer();
  await waitForHealth();
  const res = await jsonPost("/impact", { repo_path: repoRoot, changed_module: changedModule });
  return res.body;
}

async function risk(repoRoot, changedModule, hasRelatedTests) {
  startAnalyzer();
  await waitForHealth();
  const res = await jsonPost("/risk", {
    repo_path: repoRoot,
    changed_module: changedModule,
    has_related_tests: !!hasRelatedTests,
  });
  return res.body;
}

async function tests(repoRoot, changedModule) {
  startAnalyzer();
  await waitForHealth();
  const res = await jsonPost("/tests", { repo_path: repoRoot, changed_module: changedModule });
  return res.body;
}

async function report(repoRoot, changedModule) {
  startAnalyzer();
  await waitForHealth();
  const [analysis, impactResult, riskResult, testsResult] = await Promise.all([
    jsonPost("/analyze", { repo_path: repoRoot }),
    jsonPost("/impact", { repo_path: repoRoot, changed_module: changedModule }),
    jsonPost("/risk", { repo_path: repoRoot, changed_module: changedModule, has_related_tests: false }),
    jsonPost("/tests", { repo_path: repoRoot, changed_module: changedModule }),
  ]);
  if (analysis.status !== 200) throw new Error(analysis.body.error || "Analysis failed.");
  return {
    repo_path: repoRoot,
    changed_module: changedModule,
    generated_at: new Date().toISOString(),
    repository: analysis.body,
    impact: impactResult.body,
    risk: riskResult.body,
    tests: testsResult.body,
  };
}

module.exports = {
  startAnalyzer,
  stopAnalyzer,
  analyzeRepository,
  impact,
  risk,
  tests,
  report,
};
