import "dotenv/config";
import { z } from "zod";
import type { AgentConfig } from "./types.js";

const boolFromEnv = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((value) => {
    if (typeof value === "boolean") return value;
    if (!value) return false;
    return ["1", "true", "yes", "on"].includes(value.toLowerCase());
  });

const envSchema = z.object({
  AGENT_MODE: z.enum(["dry-run", "live"]).default("dry-run"),
  AGENT_GOAL: z
    .string()
    .min(1)
    .default("Win the SAP + Ace Data Cloud bounty with a useful autonomous market-intelligence workflow"),
  ACEDATACLOUD_API_TOKEN: z.string().optional(),
  ACEDATACLOUD_BASE_URL: z.string().url().default("https://api.acedata.cloud"),
  X402_PAYMENT_NETWORK: z.enum(["base", "solana", "skale"]).default("base"),
  X402_PREFER_SCHEME: z.enum(["exact", "upto"]).default("upto"),
  X402B_BASE_PAYER_PRIVATE_KEY: z.string().optional(),
  SKALE_BASE_PRIVATE_KEY: z.string().optional(),
  X402B_SOLANA_PAYER_PRIVATE_KEY: z.string().optional(),
  SOLANA_RPC_URL: z.string().url().default("https://api.mainnet-beta.solana.com"),
  MAX_RUN_BUDGET_USDC: z.coerce.number().positive().default(0.5),
  SAP_RPC_URL: z.string().optional(),
  SAP_CLUSTER: z.enum(["mainnet-beta", "devnet", "localnet"]).default("mainnet-beta"),
  SAP_KEYPAIR_PATH: z.string().optional(),
  SAP_AGENT_NAME: z.string().min(1).default("Synapse Smart Bounty Agent"),
  SAP_X402_ENDPOINT: z.string().url().default("https://example.com/x402"),
  SAP_SENTINEL_WALLET: z
    .string()
    .min(32)
    .default("Ccr2yK3hLALU4p8oNRqrh4dGuvPJTth5KCLMio8cE1ph"),
  CHAT_MODEL: z.string().min(1).default("gpt-4o-mini"),
  IMAGE_PROVIDER: z.string().min(1).default("flux"),
  VIDEO_PROVIDER: z.string().min(1).default("sora"),
  SEARCH_COUNTRY: z.string().min(1).default("us"),
  SEARCH_LANGUAGE: z.string().min(1).default("en"),
  INCLUDE_VIDEO: boolFromEnv,
  WAIT_FOR_MEDIA: boolFromEnv,
  OUTPUT_DIR: z.string().min(1).default("reports")
});

type EnvInput = Partial<Record<keyof z.input<typeof envSchema>, string | boolean | number | undefined>>;

export function loadConfig(overrides: EnvInput = {}): AgentConfig {
  const parsed = envSchema.parse({ ...process.env, ...overrides });

  return {
    mode: parsed.AGENT_MODE,
    goal: parsed.AGENT_GOAL,
    aceDataCloudApiToken: emptyToUndefined(parsed.ACEDATACLOUD_API_TOKEN),
    aceDataCloudBaseUrl: parsed.ACEDATACLOUD_BASE_URL,
    x402PaymentNetwork: parsed.X402_PAYMENT_NETWORK,
    x402PreferScheme: parsed.X402_PREFER_SCHEME,
    x402BasePrivateKey: emptyToUndefined(parsed.X402B_BASE_PAYER_PRIVATE_KEY),
    skalePrivateKey: emptyToUndefined(parsed.SKALE_BASE_PRIVATE_KEY),
    x402SolanaPrivateKey: emptyToUndefined(parsed.X402B_SOLANA_PAYER_PRIVATE_KEY),
    solanaRpcUrl: parsed.SOLANA_RPC_URL,
    maxRunBudgetUsdc: parsed.MAX_RUN_BUDGET_USDC,
    sapRpcUrl: emptyToUndefined(parsed.SAP_RPC_URL),
    sapCluster: parsed.SAP_CLUSTER,
    sapKeypairPath: emptyToUndefined(parsed.SAP_KEYPAIR_PATH),
    sapAgentName: parsed.SAP_AGENT_NAME,
    sapX402Endpoint: parsed.SAP_X402_ENDPOINT,
    sapSentinelWallet: parsed.SAP_SENTINEL_WALLET,
    chatModel: parsed.CHAT_MODEL,
    imageProvider: parsed.IMAGE_PROVIDER,
    videoProvider: parsed.VIDEO_PROVIDER,
    searchCountry: parsed.SEARCH_COUNTRY,
    searchLanguage: parsed.SEARCH_LANGUAGE,
    includeVideo: parsed.INCLUDE_VIDEO ?? false,
    waitForMedia: parsed.WAIT_FOR_MEDIA ?? false,
    outputDir: parsed.OUTPUT_DIR
  };
}

function emptyToUndefined(value: string | undefined): string | undefined {
  if (!value || value.trim().length === 0) return undefined;
  return value.trim();
}
