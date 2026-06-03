import { Command } from "commander";
import { AutonomousBountyAgent } from "./agent/AutonomousBountyAgent.js";
import { loadConfig } from "./config.js";

const program = new Command();

program
  .name("sap-smart-bounty-agent")
  .description("Autonomous SAP + Ace Data Cloud bounty workflow agent")
  .version("0.1.0");

program
  .command("run")
  .description("Run the autonomous workflow")
  .option("--dry-run", "force dry-run mode")
  .option("--live", "force live mode")
  .option("--goal <goal>", "override the agent goal")
  .option("--include-video", "include optional video generation")
  .action(async (options: { dryRun?: boolean; live?: boolean; goal?: string; includeVideo?: boolean }) => {
    const overrides: Record<string, string | boolean> = {};
    if (options.dryRun) overrides.AGENT_MODE = "dry-run";
    if (options.live) overrides.AGENT_MODE = "live";
    if (options.goal) overrides.AGENT_GOAL = options.goal;
    if (options.includeVideo) overrides.INCLUDE_VIDEO = true;

    const config = loadConfig(overrides);
    const agent = new AutonomousBountyAgent(config);
    const report = await agent.run();

    console.log(`Completed ${report.id} in ${report.mode} mode.`);
    console.log(`Services: ${report.services.map((service) => `${service.service}:${service.status}`).join(", ")}`);
    console.log(`Report: ${config.outputDir}/latest.md`);
  });

await program.parseAsync(process.argv);
