const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { analyzeRepository, report } = require("../services/analysis");

const UPLOAD_DIR = path.join(__dirname, "uploads");
const DATA_DIR = path.join(__dirname, "..", "data");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const MAX_ZIP_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_FILES = 2000;
const ALLOWED_EXTS = new Set([
  ".py",
  ".txt",
  ".md",
  ".json",
  ".toml",
  ".cfg",
  ".ini",
  ".yaml",
  ".yml",
]);

function readHistory() {
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
  } catch (_) {
    return [];
  }
}
function writeHistory(h) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(h, null, 2));
}

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_ZIP_BYTES },
  fileFilter: (_req, file, cb) => {
    cb(null, path.extname(file.originalname).toLowerCase() === ".zip");
  },
});

function validateZip(zipPath) {
  const errors = [];
  const stat = fs.statSync(zipPath);
  if (stat.size > MAX_ZIP_BYTES) {
    errors.push(`Archive too large (${Math.round(stat.size / 1024 / 1024)} MB, max 50 MB).`);
  }
  let list;
  try {
    list = execFileSync(
      "python",
      [
        "-c",
        "import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1])\nfor n in z.namelist():\n    print(n)",
        zipPath,
      ],
      { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }
    );
  } catch (e) {
    return { ok: false, errors: ["Malformed or unreadable archive."], entries: [] };
  }
  const entries = parseArchiveList(list);
  if (entries.length > MAX_FILES) {
    errors.push(`Too many files (${entries.length}, max ${MAX_FILES}).`);
  }
  for (const e of entries) {
    const ext = path.extname(e.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext) && ext !== ".zip") {
      errors.push(`Disallowed file type: ${e.name}`);
    }
    if (e.name.includes("..") || path.isAbsolute(e.name)) {
      errors.push(`Unsafe path in archive: ${e.name}`);
    }
  }
  return { ok: errors.length === 0, errors, entries };
}

function parseArchiveList(text) {
  const entries = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    entries.push({ name: trimmed });
  }
  return entries;
}

function extractZip(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  execFileSync(
    "python",
    [
      "-c",
      "import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1])\nz.extractall(sys.argv[2])\nz.close()",
      zipPath,
      destDir,
    ],
    { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 }
  );
  return destDir;
}

function setupUploadRoutes(app) {
  app.post("/api/analyze", upload.single("zip"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No zip file uploaded." });
    }

    const validation = validateZip(req.file.path);
    if (!validation.ok) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: validation.errors.join(" ") });
    }

    const extractDir = path.join(UPLOAD_DIR, `extracted-${Date.now()}`);
    try {
      extractZip(req.file.path, extractDir);
    } catch (e) {
      fs.unlinkSync(req.file.path);
      return res.status(500).json({ error: "Failed to extract archive." });
    }
    fs.unlinkSync(req.file.path);

    let result;
    try {
      result = await analyzeRepository(extractDir);
    } catch (e) {
      return res.status(500).json({ error: e.message || "Analysis failed." });
    }

    const record = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      source: req.file.originalname,
      ...result,
    };
    const h = readHistory();
    h.unshift(record);
    writeHistory(h);

    res.json({ ...result, analysisId: record.id });
  });

  app.post("/api/analyze-path", async (req, res) => {
    const { repo_path: repoPath } = req.body || {};
    if (!repoPath) {
      return res.status(400).json({ error: "repo_path is required." });
    }
    if (!fs.existsSync(repoPath)) {
      return res.status(400).json({ error: `Directory not found: ${repoPath}` });
    }
    try {
      const result = await analyzeRepository(repoPath);
      const record = {
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        source: repoPath,
        ...result,
      };
      const h = readHistory();
      h.unshift(record);
      writeHistory(h);
      res.json({ ...result, analysisId: record.id });
    } catch (e) {
      return res.status(500).json({ error: e.message || "Analysis failed." });
    }
  });

  app.post("/api/report", async (req, res) => {
    const { repo_path: repoPath, changed_module: changedModule } = req.body || {};
    if (!repoPath || !changedModule) {
      return res.status(400).json({ error: "repo_path and changed_module are required." });
    }
    try {
      const result = await report(repoPath, changedModule);
      res.json(result);
    } catch (e) {
      return res.status(500).json({ error: e.message || "Report generation failed." });
    }
  });

  app.get("/api/history", (_req, res) => res.json({ history: readHistory() }));
}

module.exports = { setupUploadRoutes, validateZip };