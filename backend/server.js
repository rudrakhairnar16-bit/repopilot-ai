const express = require("express");
const cors = require("cors");
const { setupUploadRoutes } = require("./routes/upload");
const { setupAnalysisRoutes } = require("./routes/analysis");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

setupUploadRoutes(app);
setupAnalysisRoutes(app);

app.get("/api/history", (_req, res) => {
  try {
    const fs = require("fs");
    const path = require("path");
    const HISTORY_FILE = path.join(__dirname, "data", "history.json");
    const history = JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
    res.json({ history });
  } catch (_) {
    res.json({ history: [] });
  }
});

const PORT = process.env.PORT || 4000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`RepoPilot backend listening on http://localhost:${PORT}`);
  });
}

module.exports = { app };
