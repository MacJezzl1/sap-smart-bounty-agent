import { describe, expect, it } from "vitest";
import { BountyScorer } from "../src/agent/BountyScorer.js";
import type { RunReport } from "../src/types.js";

describe("BountyScorer", () => {
  it("marks a strong dry run as demo-ready while keeping live proof partial", () => {
    const scorer = new BountyScorer();
    const score = scorer.score({
      mode: "dry-run",
      sap: {
        registration: { action: "register", status: "success" },
        discovery: { action: "discover", status: "success" },
        sentinel: { action: "sentinel", status: "success" },
        metrics: { action: "metrics", status: "success" }
      },
      services: ["search", "chat", "image"].map((service) => ({
        service,
        status: "success" as const,
        startedAt: "2026-06-03T00:00:00.000Z",
        completedAt: "2026-06-03T00:00:01.000Z",
        quote: { service, path: "/x", network: "base", status: "dry-run" as const, estimatedUsdc: 0.01 },
        output: {}
      })),
      budget: { maxUsdc: 1, estimatedUsdc: 0.03, spentUsdc: 0.03 }
    } satisfies Pick<RunReport, "mode" | "sap" | "services" | "budget">);

    expect(score.rating).toBe("demo-ready");
    expect(score.checks.find((check) => check.id === "live-proof")?.status).toBe("missing");
  });
});
