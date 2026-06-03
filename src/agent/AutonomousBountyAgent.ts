import { join } from "node:path";
import type { AgentConfig, RunReport, ServiceReceipt, WorkflowPlan } from "../types.js";
import { createRunId } from "../utils/hash.js";
import { writeJsonFile, writeTextFile } from "../utils/json.js";
import { fileSafeTimestamp, nowIso } from "../utils/time.js";
import { BudgetGuard } from "./BudgetGuard.js";
import { BountyScorer } from "./BountyScorer.js";
import { SmartPlanner } from "./SmartPlanner.js";
import { AceDataCloudGateway } from "../services/AceDataCloudGateway.js";
import { SapGateway } from "../services/SapGateway.js";

export class AutonomousBountyAgent {
  private readonly planner: SmartPlanner;
  private readonly sap: SapGateway;
  private readonly ace: AceDataCloudGateway;
  private readonly budget: BudgetGuard;
  private readonly scorer: BountyScorer;

  constructor(private readonly config: AgentConfig) {
    this.planner = new SmartPlanner(config);
    this.sap = new SapGateway(config);
    this.ace = new AceDataCloudGateway(config);
    this.budget = new BudgetGuard(config.maxRunBudgetUsdc);
    this.scorer = new BountyScorer();
  }

  async run(): Promise<RunReport> {
    const id = createRunId("sap_bounty");
    const startedAt = nowIso();
    const registration = await this.sap.registerAgent();
    const discoveryResult = await this.sap.discoverTools(this.config.goal);
    const sentinel = await this.sap.touchSentinel();
    const plan = this.planner.createPlan(this.config.goal, discoveryResult.candidates);
    const services: ServiceReceipt[] = [];

    const searchStep = requireStep(plan, "ace-serp");
    const search = await this.ace.search(plan.prompts.searchQuery, searchStep.estimatedCostUsdc);
    this.reserveAndRecord(search, searchStep.estimatedCostUsdc);
    services.push(search);

    const searchBrief = this.planner.summarizeSearchResult(search.output);
    const chatStep = requireStep(plan, "ace-chat");
    const chat = await this.ace.analyze(plan.prompts.analysisPrompt, searchBrief, chatStep.estimatedCostUsdc);
    this.reserveAndRecord(chat, chatStep.estimatedCostUsdc);
    services.push(chat);

    const imageStep = requireStep(plan, "ace-image");
    const image = await this.ace.image(plan.prompts.imagePrompt, imageStep.estimatedCostUsdc);
    this.reserveAndRecord(image, imageStep.estimatedCostUsdc);
    services.push(image);

    if (this.config.includeVideo) {
      const videoStep = requireStep(plan, "ace-video");
      const video = await this.ace.video(plan.prompts.videoPrompt, videoStep.estimatedCostUsdc);
      this.reserveAndRecord(video, videoStep.estimatedCostUsdc);
      services.push(video);
    }

    const metrics = await this.sap.recordMetrics(services.filter((service) => service.status === "success").length);
    const completedAt = nowIso();

    const budget = this.budget.snapshot();
    const reportDraft = {
      mode: this.config.mode,
      sap: {
        registration,
        discovery: discoveryResult.receipt,
        sentinel,
        metrics
      },
      services,
      budget
    };

    const report: RunReport = {
      id,
      mode: this.config.mode,
      goal: this.config.goal,
      startedAt,
      completedAt,
      sap: {
        registration,
        discovery: discoveryResult.receipt,
        sentinel,
        metrics
      },
      plan,
      services,
      score: this.scorer.score(reportDraft),
      budget,
      summary: {
        title: "Autonomous SAP + Ace Data Cloud bounty workflow",
        bullets: this.planner.buildRunSummary(plan, services.length),
        nextActions: [
          "Run live mode with SAP RPC and funded x402 wallet.",
          "Record a short demo showing the generated report and receipts.",
          "Post the GitHub repository and demo on X with the required tags."
        ]
      }
    };

    await this.writeReports(report);
    return report;
  }

  private reserveAndRecord(receipt: ServiceReceipt, fallbackEstimateUsdc: number): void {
    if (receipt.quote) {
      receipt.costUsdc = this.budget.reserve(receipt.service, receipt.quote, fallbackEstimateUsdc);
    }
    this.budget.record(receipt);
  }

  private async writeReports(report: RunReport): Promise<void> {
    const jsonPath = join(this.config.outputDir, `${fileSafeTimestamp()}-${report.id}.json`);
    const markdownPath = join(this.config.outputDir, "latest.md");
    await writeJsonFile(jsonPath, report);
    await writeTextFile(markdownPath, renderMarkdown(report));
  }
}

function requireStep(plan: WorkflowPlan, id: string) {
  const step = plan.steps.find((candidate) => candidate.id === id);
  if (!step) throw new Error(`Workflow plan is missing step ${id}`);
  return step;
}

function renderMarkdown(report: RunReport): string {
  const serviceLines = report.services
    .map((service) => {
      const quote = service.quote?.estimatedUsdc !== undefined ? `${service.quote.estimatedUsdc.toFixed(6)} USDC` : "n/a";
      return `- ${service.service}: ${service.status}, quote ${quote}`;
    })
    .join("\n");

  const toolLines = report.plan.selectedTools
    .map((tool) => `- ${tool.name} (${tool.capability}) score ${tool.score}: ${tool.reasons.join(", ")}`)
    .join("\n");

  const scoreLines = report.score.checks
    .map((check) => `- ${check.label}: ${check.status} (${check.points}/${check.maxPoints}) - ${check.details}`)
    .join("\n");

  return [
    `# ${report.summary.title}`,
    "",
    `Run: ${report.id}`,
    `Mode: ${report.mode}`,
    `Goal: ${report.goal}`,
    `Started: ${report.startedAt}`,
    `Completed: ${report.completedAt}`,
    `Score: ${report.score.total}/${report.score.maxTotal} (${report.score.percentage}%)`,
    `Rating: ${report.score.rating}`,
    "",
    "## Bounty Readiness Score",
    "",
    scoreLines,
    "",
    "## SAP Receipts",
    "",
    `- Registration: ${report.sap.registration.status}`,
    `- Discovery: ${report.sap.discovery.status}`,
    `- Sentinel: ${report.sap.sentinel.status}`,
    `- Metrics: ${report.sap.metrics.status}`,
    "",
    "## Selected Tools",
    "",
    toolLines,
    "",
    "## Ace Service Receipts",
    "",
    serviceLines,
    "",
    "## Budget",
    "",
    `- Max: ${report.budget.maxUsdc.toFixed(6)} USDC`,
    `- Estimated: ${report.budget.estimatedUsdc.toFixed(6)} USDC`,
    `- Spent/Reserved: ${report.budget.spentUsdc.toFixed(6)} USDC`,
    "",
    "## Summary",
    "",
    ...report.summary.bullets.map((bullet) => `- ${bullet}`),
    "",
    "## Next Actions",
    "",
    ...report.summary.nextActions.map((action) => `- ${action}`),
    ""
  ].join("\n");
}
