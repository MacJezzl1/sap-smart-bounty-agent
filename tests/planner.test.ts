import { describe, expect, it } from "vitest";
import { SmartPlanner } from "../src/agent/SmartPlanner.js";
import { loadConfig } from "../src/config.js";
import type { ToolCandidate } from "../src/types.js";

describe("SmartPlanner", () => {
  it("ranks active SAP and Ace candidates above unrelated inactive tools", () => {
    const planner = new SmartPlanner(loadConfig({ AGENT_MODE: "dry-run" }));
    const candidates: ToolCandidate[] = [
      {
        id: "bad",
        name: "Inactive toy",
        protocol: "misc",
        capability: "misc:toy",
        active: false,
        reputationScore: 10,
        source: "local"
      },
      {
        id: "search",
        name: "Ace Search",
        protocol: "acedatacloud",
        capability: "acedata:serp-google x402 search",
        active: true,
        reputationScore: 90,
        source: "sap"
      }
    ];

    const ranked = planner.rankCandidates("autonomous x402 search agent", candidates);
    expect(ranked[0]?.id).toBe("search");
    expect(ranked[0]?.score).toBeGreaterThan(ranked[1]?.score ?? 0);
  });

  it("creates a video step only when configured", () => {
    const noVideo = new SmartPlanner(loadConfig({ AGENT_MODE: "dry-run", INCLUDE_VIDEO: false }));
    const withVideo = new SmartPlanner(loadConfig({ AGENT_MODE: "dry-run", INCLUDE_VIDEO: true }));

    expect(noVideo.createPlan("goal", []).steps.some((step) => step.service === "video")).toBe(false);
    expect(withVideo.createPlan("goal", []).steps.some((step) => step.service === "video")).toBe(true);
  });
});
