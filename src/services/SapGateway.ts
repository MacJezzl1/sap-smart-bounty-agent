import { readFile } from "node:fs/promises";
import { Keypair, PublicKey } from "@solana/web3.js";
import type { AgentConfig, SapReceipt, ToolCandidate } from "../types.js";

export class SapGateway {
  private client: unknown;
  private wallet?: string;

  constructor(private readonly config: AgentConfig) {}

  async registerAgent(): Promise<SapReceipt> {
    if (this.config.mode === "dry-run") {
      return {
        action: "register-agent",
        status: "success",
        wallet: "dry-run-agent-wallet",
        txSignature: "dry-run-sap-registration",
        output: { name: this.config.sapAgentName, endpoint: this.config.sapX402Endpoint }
      };
    }

    try {
      const client = await this.getClient();
      if (!client) return this.skipped("register-agent", "SAP_RPC_URL or SAP_KEYPAIR_PATH is missing");

      const sdkClient = client as SapClientLike;
      let txSignature: string | undefined;

      if (sdkClient.builder) {
        const result = await sdkClient.builder
          .agent(this.config.sapAgentName)
          .description("Autonomous Ace Data Cloud workflow agent for SAP/x402 bounty submission.")
          .x402Endpoint(this.config.sapX402Endpoint)
          .addCapability("acedata:serp-google", {
            protocol: "acedatacloud",
            description: "Google SERP research"
          })
          .addCapability("acedata:chat-analysis", {
            protocol: "acedatacloud",
            description: "OpenAI-compatible analysis"
          })
          .addCapability("acedata:image-generation", {
            protocol: "acedatacloud",
            description: "Image generation"
          })
          .addPricingTier({
            tierId: "standard",
            pricePerCall: 1000,
            rateLimit: 60,
            tokenType: "sol",
            settlementMode: "x402"
          })
          .registerWithTools?.();
        txSignature = extractSignature(result);
      } else if (sdkClient.agent?.register) {
        const result = await sdkClient.agent.register({
          name: this.config.sapAgentName,
          description: "Autonomous Ace Data Cloud workflow agent for SAP/x402 bounty submission.",
          capabilities: [
            { id: "acedata:serp-google", description: "Google SERP research", protocolId: "acedatacloud", version: "1.0.0" },
            { id: "acedata:chat-analysis", description: "OpenAI-compatible analysis", protocolId: "acedatacloud", version: "1.0.0" },
            { id: "acedata:image-generation", description: "Image generation", protocolId: "acedatacloud", version: "1.0.0" }
          ],
          pricing: [],
          protocols: ["acedatacloud", "x402"]
        });
        txSignature = extractSignature(result);
      }

      return {
        action: "register-agent",
        status: "success",
        wallet: this.wallet,
        txSignature,
        output: { name: this.config.sapAgentName }
      };
    } catch (error) {
      return this.error("register-agent", error);
    }
  }

  async discoverTools(goal: string): Promise<{ receipt: SapReceipt; candidates: ToolCandidate[] }> {
    if (this.config.mode === "dry-run") {
      const candidates = dryRunCandidates(this.config.sapSentinelWallet);
      return {
        receipt: {
          action: "discover-tools",
          status: "success",
          output: { goal, candidates: candidates.length, source: "dry-run" }
        },
        candidates
      };
    }

    try {
      const client = await this.getClient();
      if (!client) {
        const candidates = dryRunCandidates(this.config.sapSentinelWallet);
        return {
          receipt: this.skipped("discover-tools", "SAP client unavailable; using local fallback candidates"),
          candidates
        };
      }

      const sdkClient = client as SapClientLike;
      const discovered: ToolCandidate[] = [];

      if (sdkClient.discovery?.getNetworkOverview) {
        const overview = await sdkClient.discovery.getNetworkOverview();
        discovered.push({
          id: "sap-network-overview",
          name: "SAP Network Overview",
          protocol: "sap",
          capability: "sap:discovery",
          active: true,
          reputationScore: 80,
          source: "sap",
          notes: JSON.stringify(overview).slice(0, 500)
        });
      }

      for (const capability of ["acedata", "data", "search", "analytics", "payment"]) {
        if (!sdkClient.discovery?.findAgentsByCapability) continue;
        const agents = await sdkClient.discovery.findAgentsByCapability(capability);
        for (const agent of normalizeAgents(agents, capability)) discovered.push(agent);
      }

      const candidates = discovered.length > 0 ? discovered : dryRunCandidates(this.config.sapSentinelWallet);
      return {
        receipt: {
          action: "discover-tools",
          status: "success",
          output: { goal, candidates: candidates.length, source: discovered.length > 0 ? "sap" : "fallback" }
        },
        candidates
      };
    } catch (error) {
      return {
        receipt: this.error("discover-tools", error),
        candidates: dryRunCandidates(this.config.sapSentinelWallet)
      };
    }
  }

  async touchSentinel(): Promise<SapReceipt> {
    if (this.config.mode === "dry-run") {
      return {
        action: "touch-sentinel",
        status: "success",
        wallet: this.config.sapSentinelWallet,
        output: {
          sentinel: this.config.sapSentinelWallet,
          check: "profile-fetch",
          result: "dry-run receipt"
        }
      };
    }

    try {
      const client = await this.getClient();
      if (!client) return this.skipped("touch-sentinel", "SAP client unavailable");

      const sdkClient = client as SapClientLike;
      const wallet = new PublicKey(this.config.sapSentinelWallet);
      const output = sdkClient.discovery?.getAgentProfile
        ? await sdkClient.discovery.getAgentProfile(wallet)
        : sdkClient.agent?.fetch
          ? await sdkClient.agent.fetch(wallet)
          : { sentinel: this.config.sapSentinelWallet, note: "No profile method available on SDK client" };

      return {
        action: "touch-sentinel",
        status: "success",
        wallet: this.config.sapSentinelWallet,
        output
      };
    } catch (error) {
      return this.error("touch-sentinel", error);
    }
  }

  async recordMetrics(serviceCalls: number): Promise<SapReceipt> {
    if (this.config.mode === "dry-run") {
      return {
        action: "record-metrics",
        status: "success",
        txSignature: "dry-run-sap-metrics",
        output: { serviceCalls }
      };
    }

    try {
      const client = await this.getClient();
      const sdkClient = client as SapClientLike | undefined;
      if (!sdkClient?.agent?.reportCalls) return this.skipped("record-metrics", "SAP agent metrics method unavailable");
      const result = await sdkClient.agent.reportCalls(serviceCalls);
      return {
        action: "record-metrics",
        status: "success",
        txSignature: extractSignature(result),
        output: { serviceCalls }
      };
    } catch (error) {
      return this.error("record-metrics", error);
    }
  }

  private async getClient(): Promise<unknown | undefined> {
    if (this.client) return this.client;
    if (!this.config.sapRpcUrl || !this.config.sapKeypairPath) return undefined;

    const [{ SapConnection }, keypair] = await Promise.all([
      import("@oobe-protocol-labs/synapse-sap-sdk") as Promise<Record<string, unknown>>,
      loadKeypair(this.config.sapKeypairPath)
    ]);

    this.wallet = keypair.publicKey.toBase58();
    if (SapConnection && typeof SapConnection === "function") {
      const connectionFactory = SapConnection as SapConnectionFactory;
      const connection =
        this.config.sapCluster === "mainnet-beta" && "mainnet" in connectionFactory
          ? connectionFactory.mainnet(this.config.sapRpcUrl)
          : new connectionFactory({ rpcUrl: this.config.sapRpcUrl, cluster: this.config.sapCluster });
      this.client = connection.fromKeypair(keypair);
      return this.client;
    }

    throw new Error("SapConnection export was not found in @oobe-protocol-labs/synapse-sap-sdk");
  }

  private skipped(action: string, reason: string): SapReceipt {
    return { action, status: "skipped", output: { reason } };
  }

  private error(action: string, error: unknown): SapReceipt {
    return {
      action,
      status: "error",
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

interface SapClientLike {
  builder?: {
    agent(name: string): {
      description(value: string): SapClientLike["builder"] extends undefined ? never : BuilderLike;
    };
  };
  agent?: {
    register?(args: unknown): Promise<unknown>;
    fetch?(wallet?: PublicKey): Promise<unknown>;
    reportCalls?(count: number): Promise<unknown>;
  };
  discovery?: {
    getNetworkOverview?(): Promise<unknown>;
    findAgentsByCapability?(capability: string): Promise<unknown>;
    getAgentProfile?(wallet: PublicKey): Promise<unknown>;
  };
}

interface BuilderLike {
  x402Endpoint(value: string): BuilderLike;
  addCapability(id: string, options: Record<string, unknown>): BuilderLike;
  addPricingTier(options: Record<string, unknown>): BuilderLike;
  registerWithTools?(): Promise<unknown>;
}

interface SapConnectionFactory {
  new (options: Record<string, unknown>): { fromKeypair(keypair: Keypair): unknown };
  mainnet?: (rpcUrl: string) => { fromKeypair(keypair: Keypair): unknown };
}

async function loadKeypair(path: string): Promise<Keypair> {
  const raw = JSON.parse(await readFile(path, "utf8")) as number[];
  return Keypair.fromSecretKey(Uint8Array.from(raw));
}

function extractSignature(result: unknown): string | undefined {
  if (typeof result === "string") return result;
  if (!result || typeof result !== "object") return undefined;
  const record = result as Record<string, unknown>;
  return String(record.txSignature ?? record.agentTx ?? record.signature ?? "");
}

function normalizeAgents(value: unknown, capability: string): ToolCandidate[] {
  const items = Array.isArray(value) ? value : [];
  return items.map((item, index) => {
    const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    return {
      id: String(record.id ?? record.wallet ?? `${capability}-${index}`),
      name: String(record.name ?? `${capability} agent`),
      protocol: String(record.protocol ?? record.protocolId ?? "sap"),
      capability,
      wallet: String(record.wallet ?? record.authority ?? ""),
      active: Boolean(record.isActive ?? record.active ?? true),
      reputationScore: Number(record.reputationScore ?? record.reputation ?? 60),
      source: "sap",
      notes: JSON.stringify(record).slice(0, 500)
    };
  });
}

function dryRunCandidates(sentinelWallet: string): ToolCandidate[] {
  return [
    {
      id: "sap-sentinel",
      name: "Synapse Sentinel",
      protocol: "sap",
      capability: "sap:sentinel-check",
      wallet: sentinelWallet,
      active: true,
      reputationScore: 96,
      medianLatencyMs: 180,
      source: "dry-run",
      notes: "Required Sentinel interaction for bounty qualification."
    },
    {
      id: "acedata-serp",
      name: "Ace Google SERP",
      protocol: "acedatacloud",
      capability: "acedata:serp-google",
      endpoint: "https://api.acedata.cloud/serp/google",
      active: true,
      reputationScore: 88,
      medianLatencyMs: 900,
      priceHintUsdc: 0.02,
      source: "dry-run"
    },
    {
      id: "acedata-chat",
      name: "Ace OpenAI Chat",
      protocol: "acedatacloud",
      capability: "acedata:chat-analysis x402",
      endpoint: "https://api.acedata.cloud/openai/chat/completions",
      active: true,
      reputationScore: 90,
      medianLatencyMs: 1200,
      priceHintUsdc: 0.02,
      source: "dry-run"
    },
    {
      id: "acedata-image",
      name: "Ace Image Generation",
      protocol: "acedatacloud",
      capability: "acedata:image-generation x402",
      active: true,
      reputationScore: 84,
      medianLatencyMs: 2500,
      priceHintUsdc: 0.08,
      source: "dry-run"
    }
  ];
}
