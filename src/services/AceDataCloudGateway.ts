import { AceDataCloud } from "@acedatacloud/sdk";
import { createX402PaymentHandler } from "@acedatacloud/x402-client";
import type { AgentConfig, ServiceReceipt } from "../types.js";
import { nowIso } from "../utils/time.js";
import { PaymentProbe } from "./PaymentProbe.js";
import { createEvmTypedDataProvider, createSolanaKeypairWallet } from "./x402Providers.js";

type AceClient = InstanceType<typeof AceDataCloud>;

export class AceDataCloudGateway {
  private readonly probe: PaymentProbe;
  private client?: AceClient;

  constructor(private readonly config: AgentConfig) {
    this.probe = new PaymentProbe(config);
  }

  async search(query: string, estimateUsdc: number): Promise<ServiceReceipt> {
    const startedAt = nowIso();
    const path = "/serp/google";
    const body = {
      query,
      type: "search",
      country: this.config.searchCountry,
      language: this.config.searchLanguage
    };
    const quote = await this.probe.probe("search", path, body, estimateUsdc);

    if (this.config.mode === "dry-run") {
      return this.success("search", startedAt, quote, quote.estimatedUsdc, drySearchResult(query));
    }

    try {
      const result = await this.getClient().search.google(body);
      return this.success("search", startedAt, quote, quote.estimatedUsdc, result);
    } catch (error) {
      return this.error("search", startedAt, quote, error);
    }
  }

  async analyze(prompt: string, searchBrief: string, estimateUsdc: number): Promise<ServiceReceipt> {
    const startedAt = nowIso();
    const path = "/openai/chat/completions";
    const body = {
      model: this.config.chatModel,
      messages: [
        { role: "system", content: "You are a concise autonomous-agent bounty strategist." },
        { role: "user", content: `${prompt}\n\nSearch findings:\n${searchBrief}` }
      ],
      max_tokens: 600
    };
    const quote = await this.probe.probe("chat", path, body, estimateUsdc);

    if (this.config.mode === "dry-run") {
      return this.success("chat", startedAt, quote, quote.estimatedUsdc, dryChatResult(searchBrief));
    }

    try {
      const result = await this.getClient().openai.chat.completions.create(body);
      return this.success("chat", startedAt, quote, quote.estimatedUsdc, result);
    } catch (error) {
      return this.error("chat", startedAt, quote, error);
    }
  }

  async image(prompt: string, estimateUsdc: number): Promise<ServiceReceipt> {
    const startedAt = nowIso();
    const provider = this.config.imageProvider;
    const path = provider === "midjourney" ? "/midjourney/imagine" : `/${provider}/images`;
    const body: {
      prompt: string;
      wait: boolean;
      maxWait?: number;
    } = {
      prompt,
      wait: this.config.waitForMedia
    };
    if (this.config.waitForMedia) body.maxWait = 180_000;
    const quote = await this.probe.probe("image", path, body, estimateUsdc);

    if (this.config.mode === "dry-run") {
      return this.success("image", startedAt, quote, quote.estimatedUsdc, {
        provider,
        prompt,
        image_url: "dry-run://generated/bounty-agent-workflow.png"
      });
    }

    try {
      const result = await this.getClient().images.generate({ ...body, provider });
      return this.success("image", startedAt, quote, quote.estimatedUsdc, normalizeTaskLike(result));
    } catch (error) {
      return this.error("image", startedAt, quote, error);
    }
  }

  async video(prompt: string, estimateUsdc: number): Promise<ServiceReceipt> {
    const startedAt = nowIso();
    const provider = this.config.videoProvider;
    const path = `/${provider}/videos`;
    const body: {
      prompt: string;
      wait: boolean;
      maxWait?: number;
    } = {
      prompt,
      wait: this.config.waitForMedia
    };
    if (this.config.waitForMedia) body.maxWait = 300_000;
    const quote = await this.probe.probe("video", path, body, estimateUsdc);

    if (this.config.mode === "dry-run") {
      return this.success("video", startedAt, quote, quote.estimatedUsdc, {
        provider,
        prompt,
        video_url: "dry-run://generated/bounty-agent-demo.mp4"
      });
    }

    try {
      const result = await this.getClient().video.generate({ ...body, provider });
      return this.success("video", startedAt, quote, quote.estimatedUsdc, normalizeTaskLike(result));
    } catch (error) {
      return this.error("video", startedAt, quote, error);
    }
  }

  private getClient(): AceClient {
    if (this.client) return this.client;

    if (this.config.aceDataCloudApiToken) {
      this.client = new AceDataCloud({
        apiToken: this.config.aceDataCloudApiToken,
        baseURL: this.config.aceDataCloudBaseUrl
      });
      return this.client;
    }

    const paymentHandler = this.createPaymentHandler();
    this.client = new AceDataCloud({
      baseURL: this.config.aceDataCloudBaseUrl,
      paymentHandler: paymentHandler as never
    });
    return this.client;
  }

  private createPaymentHandler(): ReturnType<typeof createX402PaymentHandler> {
    if (this.config.x402PaymentNetwork === "solana") {
      if (!this.config.x402SolanaPrivateKey) {
        throw new Error("X402B_SOLANA_PAYER_PRIVATE_KEY is required for Solana x402 live mode");
      }
      return createX402PaymentHandler({
        network: "solana",
        solanaWallet: createSolanaKeypairWallet(this.config.x402SolanaPrivateKey, this.config.solanaRpcUrl),
        preferScheme: this.config.x402PreferScheme
      });
    }

    const privateKey =
      this.config.x402PaymentNetwork === "skale" ? this.config.skalePrivateKey : this.config.x402BasePrivateKey;
    if (!privateKey) {
      throw new Error(
        this.config.x402PaymentNetwork === "skale"
          ? "SKALE_BASE_PRIVATE_KEY is required for SKALE x402 live mode"
          : "X402B_BASE_PAYER_PRIVATE_KEY is required for Base x402 live mode"
      );
    }
    const { provider, address } = createEvmTypedDataProvider(privateKey);
    return createX402PaymentHandler({
      network: this.config.x402PaymentNetwork,
      evmProvider: provider,
      evmAddress: address,
      preferScheme: this.config.x402PreferScheme
    });
  }

  private success(
    service: string,
    startedAt: string,
    quote: ServiceReceipt["quote"],
    costUsdc: number | undefined,
    output: unknown
  ): ServiceReceipt {
    return {
      service,
      status: "success",
      startedAt,
      completedAt: nowIso(),
      quote,
      costUsdc,
      output
    };
  }

  private error(service: string, startedAt: string, quote: ServiceReceipt["quote"], error: unknown): ServiceReceipt {
    return {
      service,
      status: "error",
      startedAt,
      completedAt: nowIso(),
      quote,
      output: null,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

function drySearchResult(query: string): Record<string, unknown> {
  return {
    query,
    organic_results: [
      {
        title: "OOBE Protocol SAP bounty",
        snippet: "Build an autonomous on-chain agent that discovers tools, executes tasks, and settles payments."
      },
      {
        title: "Ace Data Cloud x402 APIs",
        snippet: "Use multiple AI services with pay-per-request USDC settlement through x402."
      },
      {
        title: "Synapse Sentinel agent",
        snippet: "Sentinel usage can prove the agent interacted with SAP network services."
      }
    ]
  };
}

function dryChatResult(searchBrief: string): Record<string, unknown> {
  return {
    choices: [
      {
        message: {
          content: [
            "Strategy: build a legitimate research-to-content agent instead of volume loops.",
            "Use SERP for current signals, chat for synthesis, image generation for demo proof, and SAP Sentinel for validation.",
            "Evidence to show: SAP discovery receipt, x402 quote/payment receipt, Ace service receipts, and the generated report.",
            "",
            searchBrief
          ].join("\n")
        }
      }
    ]
  };
}

function normalizeTaskLike(value: unknown): unknown {
  if (value && typeof value === "object" && "id" in value && "get" in value) {
    return { task_id: String((value as { id: unknown }).id), status: "submitted" };
  }
  return value;
}
