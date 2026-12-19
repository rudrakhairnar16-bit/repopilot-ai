const { impact, risk, tests } = require("../services/analysis");

function setupAnalysisRoutes(app) {
  app.post("/api/impact", async (req, res) => {
    const { repo_path: repoPath, changed_module: changedModule } = req.body || {};
    if (!repoPath || !changedModule) {
      return res.status(400).json({ error: "repo_path and changed_module are required." });
    }
    try {
      const result = await impact(repoPath, changedModule);
      res.json(result);
    } catch (e) {
      res.status(500).json({ error: e.message || "Impact analysis failed." });
    }
  });

  app.post("/api/risk", async (req, res) => {
    const { repo_path: repoPath, changed_module: changedModule, has_related_tests: hasRelatedTests } = req.body || {};
    if (!repoPath || !changedModule) {
      return res.status(400).json({ error: "repo_path and changed_module are required." });
    }
    try {
      const result = await risk(repoPath, changedModule, hasRelatedTests);
      res.json(result);
    } catch (e) {
      res.status(500).json({ error: e.message || "Risk scoring failed." });
    }
  });

  app.post("/api/tests", async (req, res) => {
    const { repo_path: repoPath, changed_module: changedModule } = req.body || {};
    if (!repoPath || !changedModule) {
      return res.status(400).json({ error: "repo_path and changed_module are required." });
    }
    try {
      const result = await tests(repoPath, changedModule);
      res.json(result);
    } catch (e) {
      res.status(500).json({ error: e.message || "Test recommendations failed." });
    }
  });
}

module.exports = { setupAnalysisRoutes };
