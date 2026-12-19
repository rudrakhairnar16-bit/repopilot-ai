import { describe, it, expect, vi, beforeEach } from "vitest";

describe("api.ts contracts", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("exports expected API functions", async () => {
    const mod = await import("./api.ts");
    expect(typeof mod.analyzeRepo).toBe("function");
    expect(typeof mod.getImpact).toBe("function");
    expect(typeof mod.getRisk).toBe("function");
    expect(typeof mod.getTests).toBe("function");
    expect(typeof mod.getReport).toBe("function");
    expect(typeof mod.getHistory).toBe("function");
    expect(typeof mod.API_BASE).toBe("string");
  });
});
