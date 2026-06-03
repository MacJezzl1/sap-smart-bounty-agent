import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AutonomousBountyAgent } from "../src/agent/AutonomousBountyAgent.js";
import { loadConfig } from "../src/config.js";

describe("AutonomousBountyAgent dry run", () => {
  it("runs the full workflow without live credentials", async () => {
    const outputDir = await mkdtemp(join(tmpdir(), "sap-bounty-agent-"));
    try {
      const config = loadConfig({
        AGENT_MODE: "dry-run",
        OUTPUT_DIR: outputDir,
        MAX_RUN_BUDGET_USDC: "1"
      });
      const report = await new AutonomousBountyAgent(config).run();

      expect(report.mode).toBe("dry-run");
      expect(report.sap.sentinel.status).toBe("success");
      expect(report.services).toHaveLength(3);
      expect(report.services.every((service) => service.status === "success")).toBe(true);
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });
});
