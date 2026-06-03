import type {
  AgentConfig,
  RankedToolCandidate,
  ToolCandidate,
  WorkflowPlan,
  WorkflowStep
} from "../types.js";

const CAPABILITY_WEIGHTS: Record<string, number> = {
  search: 20,
  data: 18,
  analysis: 18,
  chat: 14,
  image: 12,
  payment: 10,
  sentinel: 10,
  x402: 8,
  video: 6
};

export class SmartPlanner {
  constructor(private readonly config: AgentConfig) {}

  createPlan(goal: string, candidates: ToolCandidate[]): WorkflowPlan {
    const selectedTools = this.rankCandidates(goal, candidates).slice(0, 5);
    const steps: WorkflowStep[] = [
      {
        id: "sap-discovery",
        service: "sap",
        purpose: "Discover and validate useful SAP agents before spending on AI services.",
        capability: "sap:discovery",
        estimatedCostUsdc: 0
      },
      {
        id: "ace-serp",
        service: "search",
        purpose: "Collect current market and bounty context.",
        capability: "acedata:serp-google",
        estimatedCostUsdc: 0.02
      },
      {
        id: "ace-chat",
        service: "chat",
        purpose: "Turn research into a concise strategy and demo narrative.",
        capability: "acedata:chat-analysis",
        estimatedCostUsdc: 0.02
      },
      {
        id: "ace-image",
        service: "image",
        purpose: "Generate one visual proof asset for the walkthrough.",
        capability: "acedata:image-generation",
        estimatedCostUsdc: 0.08
      }
    ];

    if (this.config.includeVideo) {
      steps.push({
        id: "ace-video",
        service: "video",
        purpose: "Generate an optional short visual demo clip.",
        capability: "acedata:video-generation",
        estimatedCostUsdc: 0.2
      });
    }

    steps.push({
      id: "report",
      service: "report",
      purpose: "Write a submission-ready receipt that proves autonomy.",
      capability: "local:reporting",
      estimatedCostUsdc: 0
    });

    return {
      goal,
      selectedTools,
      steps,
      prompts: {
        searchQuery: this.buildSearchQuery(goal),
        analysisPrompt: this.buildAnalysisPrompt(goal),
        imagePrompt: this.buildImagePrompt(goal),
        videoPrompt: this.buildVideoPrompt(goal)
      }
    };
  }

  rankCandidates(goal: string, candidates: ToolCandidate[]): RankedToolCandidate[] {
    const normalizedGoal = goal.toLowerCase();
    return candidates
      .map((candidate) => {
        const reasons: string[] = [];
        let score = candidate.active ? 25 : -25;

        if (candidate.active) reasons.push("active");
        if (candidate.source === "sap") {
          score += 15;
          reasons.push("live SAP source");
        }

        const capabilityText = `${candidate.capability} ${candidate.protocol} ${candidate.name}`.toLowerCase();
        for (const [keyword, weight] of Object.entries(CAPABILITY_WEIGHTS)) {
          if (capabilityText.includes(keyword) || normalizedGoal.includes(keyword)) {
            score += weight;
            reasons.push(`matches ${keyword}`);
          }
        }

        score += Math.min(25, candidate.reputationScore / 4);
        if (candidate.medianLatencyMs) {
          const latencyBonus = Math.max(0, 12 - candidate.medianLatencyMs / 250);
          score += latencyBonus;
          reasons.push(`latency ${candidate.medianLatencyMs}ms`);
        }
        if (candidate.priceHintUsdc !== undefined) {
          const pricePenalty = Math.min(15, candidate.priceHintUsdc * 50);
          score -= pricePenalty;
          reasons.push(`price ${candidate.priceHintUsdc.toFixed(4)} USDC`);
        }

        return { ...candidate, score: Math.round(score * 100) / 100, reasons };
      })
      .sort((a, b) => b.score - a.score);
  }

  summarizeSearchResult(searchResult: unknown): string {
    const records = extractSearchRecords(searchResult).slice(0, 5);
    if (records.length === 0) {
      return "No structured search results were returned; proceed with the known bounty requirements.";
    }
    return records
      .map((record, index) => `${index + 1}. ${record.title}: ${record.snippet}`)
      .join("\n");
  }

  buildRunSummary(plan: WorkflowPlan, serviceCount: number): string[] {
    return [
      `Selected ${plan.selectedTools.length} SAP/Synapse candidates from discovery.`,
      `Executed ${serviceCount} Ace Data Cloud service step(s).`,
      "Kept the workflow autonomous: no manual choice between discovery, execution, payment probing, and reporting."
    ];
  }

  private buildSearchQuery(goal: string): string {
    return `${goal} SAP x402 Ace Data Cloud Synapse Agent Protocol bounty autonomous agent`;
  }

  private buildAnalysisPrompt(goal: string): string {
    return [
      "You are preparing a concise bounty demo strategy.",
      `Goal: ${goal}`,
      "Use the supplied search findings to produce:",
      "1. the problem the agent solves,",
      "2. why the selected Ace services are legitimate usage,",
      "3. what to show in a 90 second demo,",
      "4. the exact evidence to include in the GitHub/X submission."
    ].join("\n");
  }

  private buildImagePrompt(goal: string): string {
    return [
      "A clean product-style visual for an autonomous Solana agent workflow.",
      `Theme: ${goal}.`,
      "Show discovery, AI execution, x402 payment, and final receipt as connected interface panels.",
      "Use crisp UI, readable labels, and a practical engineering aesthetic."
    ].join(" ");
  }

  private buildVideoPrompt(goal: string): string {
    return [
      "A short product demo animation showing an autonomous on-chain agent.",
      `Goal: ${goal}.`,
      "Sequence: trigger, SAP discovery, Ace AI service calls, x402 payment, report receipt."
    ].join(" ");
  }
}

function extractSearchRecords(searchResult: unknown): Array<{ title: string; snippet: string }> {
  if (!searchResult || typeof searchResult !== "object") return [];
  const root = searchResult as Record<string, unknown>;
  const possibleArrays = [
    root.organic_results,
    root.results,
    root.items,
    root.data,
    (root.response as Record<string, unknown> | undefined)?.organic_results
  ];

  for (const value of possibleArrays) {
    if (!Array.isArray(value)) continue;
    return value
      .filter((item): item is Record<string, unknown> => item != null && typeof item === "object")
      .map((item) => ({
        title: String(item.title ?? item.name ?? item.link ?? "Untitled result"),
        snippet: String(item.snippet ?? item.description ?? item.text ?? item.link ?? "")
      }));
  }
  return [];
}
