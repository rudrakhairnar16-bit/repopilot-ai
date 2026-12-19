const request = require("supertest");
const { app } = require("./server");

describe("RepoPilot AI backend API", () => {
  describe("GET /api/health", () => {
    it("returns ok", async () => {
      const res = await request(app).get("/api/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });
  });

  describe("POST /api/analyze-path", () => {
    it("analyzes a local repository directory", async () => {
      const res = await request(app)
        .post("/api/analyze-path")
        .send({ repo_path: "C:/Users/Rudra/Desktop/RepoPilot AI/sample-repo", changed_module: "pkg.math_utils" });
      expect(res.status).toBe(200);
      expect(res.body.modules).toBeDefined();
      expect(res.body.modules["pkg.math_utils"]).toBeDefined();
      expect(res.body.graph.nodes.length).toBeGreaterThan(0);
      expect(res.body.file_count).toBeGreaterThan(0);
    });

    it("returns 400 when repo_path is missing", async () => {
      const res = await request(app).post("/api/analyze-path").send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it("returns 400 for a non-existent directory", async () => {
      const res = await request(app)
        .post("/api/analyze-path")
        .send({ repo_path: "C:/does/not/exist", changed_module: "pkg.math_utils" });
      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/impact", () => {
    it("returns reverse dependency impact for a changed module", async () => {
      const res = await request(app)
        .post("/api/impact")
        .send({ repo_path: "C:/Users/Rudra/Desktop/RepoPilot AI/sample-repo", changed_module: "pkg.math_utils" });
      expect(res.status).toBe(200);
      expect(res.body.changed_module).toBe("pkg.math_utils");
      expect(Array.isArray(res.body.affected)).toBe(true);
      expect(res.body.total_affected).toBeGreaterThan(0);
      const kinds = new Set(res.body.affected.map((a) => a.kind));
      expect(kinds.has("direct") || kinds.has("transitive")).toBe(true);
    });
  });

  describe("POST /api/risk", () => {
    it("returns a risk score 0-100 with factors", async () => {
      const res = await request(app)
        .post("/api/risk")
        .send({ repo_path: "C:/Users/Rudra/Desktop/RepoPilot AI/sample-repo", changed_module: "pkg.math_utils" });
      expect(res.status).toBe(200);
      expect(res.body.risk).toBeDefined();
      expect(res.body.risk.score).toBeGreaterThanOrEqual(0);
      expect(res.body.risk.score).toBeLessThanOrEqual(100);
      expect(Array.isArray(res.body.risk.factors)).toBe(true);
      expect(res.body.risk.factors.length).toBeGreaterThan(0);
    });
  });

  describe("POST /api/tests", () => {
    it("returns test recommendations", async () => {
      const res = await request(app)
        .post("/api/tests")
        .send({ repo_path: "C:/Users/Rudra/Desktop/RepoPilot AI/sample-repo", changed_module: "pkg.math_utils" });
      expect(res.status).toBe(200);
      expect(res.body.tests).toBeDefined();
      expect(Array.isArray(res.body.tests.existing)).toBe(true);
      expect(Array.isArray(res.body.tests.generated)).toBe(true);
      expect(res.body.tests.total_recommended).toBeGreaterThan(0);
    });
  });

  describe("POST /api/report", () => {
    it("returns a combined report with repository, impact, risk, tests", async () => {
      const res = await request(app)
        .post("/api/report")
        .send({ repo_path: "C:/Users/Rudra/Desktop/RepoPilot AI/sample-repo", changed_module: "pkg.math_utils" });
      expect(res.status).toBe(200);
      expect(res.body.repo_path).toBeDefined();
      expect(res.body.changed_module).toBe("pkg.math_utils");
      expect(res.body.repository).toBeDefined();
      expect(res.body.impact).toBeDefined();
      expect(res.body.risk).toBeDefined();
      expect(res.body.tests).toBeDefined();
      expect(res.body.generated_at).toBeDefined();
    });

    it("returns 400 when fields missing", async () => {
      const res = await request(app).post("/api/report").send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe("GET /api/history", () => {
    it("returns history list", async () => {
      const res = await request(app).get("/api/history");
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.history)).toBe(true);
    });
  });
});
