export type AgentMode = "dry-run" | "live";
export type PaymentNetwork = "base" | "solana" | "skale";
export type PaymentScheme = "exact" | "upto";

export interface AgentConfig {
  mode: AgentMode;
  goal: string;
  aceDataCloudApiToken?: string | undefined;
  aceDataCloudBaseUrl: string;
  x402PaymentNetwork: PaymentNetwork;
  x402PreferScheme: PaymentScheme;
  x402BasePrivateKey?: string | undefined;
  skalePrivateKey?: string | undefined;
  x402SolanaPrivateKey?: string | undefined;
  solanaRpcUrl: string;
  maxRunBudgetUsdc: number;
  sapRpcUrl?: string | undefined;
  sapCluster: "mainnet-beta" | "devnet" | "localnet";
  sapKeypairPath?: string | undefined;
  sapAgentName: string;
  sapX402Endpoint: string;
  sapSentinelWallet: string;
  chatModel: string;
  imageProvider: string;
  videoProvider: string;
  searchCountry: string;
  searchLanguage: string;
  includeVideo: boolean;
  waitForMedia: boolean;
  outputDir: string;
}

export interface ToolCandidate {
  id: string;
  name: string;
  protocol: string;
  capability: string;
  endpoint?: string | undefined;
  wallet?: string | undefined;
  active: boolean;
  reputationScore: number;
  medianLatencyMs?: number | undefined;
  priceHintUsdc?: number | undefined;
  source: "sap" | "dry-run" | "local";
  notes?: string | undefined;
}

export interface RankedToolCandidate extends ToolCandidate {
  score: number;
  reasons: string[];
}

export interface WorkflowStep {
  id: string;
  service: "sap" | "search" | "chat" | "image" | "video" | "report";
  purpose: string;
  capability: string;
  estimatedCostUsdc: number;
}

export interface WorkflowPlan {
  goal: string;
  selectedTools: RankedToolCandidate[];
  steps: WorkflowStep[];
  prompts: {
    searchQuery: string;
    analysisPrompt: string;
    imagePrompt: string;
    videoPrompt: string;
  };
}

export interface PaymentQuote {
  service: string;
  path: string;
  network: PaymentNetwork;
  scheme?: string | undefined;
  maxAmountRequired?: string | undefined;
  decimals?: number | undefined;
  estimatedUsdc?: number | undefined;
  raw?: unknown;
  status: "dry-run" | "quoted" | "not-required" | "unavailable";
}

export interface ServiceReceipt {
  service: string;
  status: "success" | "skipped" | "error";
  startedAt: string;
  completedAt: string;
  quote?: PaymentQuote | undefined;
  costUsdc?: number | undefined;
  traceId?: string | undefined;
  txHash?: string | undefined;
  output: unknown;
  error?: string | undefined;
}

export interface SapReceipt {
  action: string;
  status: "success" | "skipped" | "error";
  txSignature?: string | undefined;
  wallet?: string | undefined;
  output?: unknown;
  error?: string | undefined;
}

export interface BountyScoreCheck {
  id: string;
  label: string;
  status: "passed" | "partial" | "missing";
  points: number;
  maxPoints: number;
  details: string;
}

export interface BountyScore {
  total: number;
  maxTotal: number;
  percentage: number;
  rating: "demo-ready" | "live-ready" | "needs-work";
  checks: BountyScoreCheck[];
}

export interface RunReport {
  id: string;
  mode: AgentMode;
  goal: string;
  startedAt: string;
  completedAt: string;
  sap: {
    registration: SapReceipt;
    discovery: SapReceipt;
    sentinel: SapReceipt;
    metrics: SapReceipt;
  };
  plan: WorkflowPlan;
  services: ServiceReceipt[];
  score: BountyScore;
  budget: {
    maxUsdc: number;
    estimatedUsdc: number;
    spentUsdc: number;
  };
  summary: {
    title: string;
    bullets: string[];
    nextActions: string[];
  };
}
