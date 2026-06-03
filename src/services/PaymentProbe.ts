import type { AgentConfig, PaymentQuote, PaymentNetwork } from "../types.js";

export class PaymentProbe {
  constructor(private readonly config: AgentConfig) {}

  async probe(service: string, path: string, body: unknown, fallbackUsdc: number): Promise<PaymentQuote> {
    if (this.config.mode === "dry-run") {
      return {
        service,
        path,
        network: this.config.x402PaymentNetwork,
        scheme: this.config.x402PreferScheme,
        maxAmountRequired: Math.round(fallbackUsdc * 1_000_000).toString(),
        decimals: 6,
        estimatedUsdc: fallbackUsdc,
        status: "dry-run"
      };
    }

    try {
      const response = await fetch(`${this.config.aceDataCloudBaseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (response.status !== 402) {
        return {
          service,
          path,
          network: this.config.x402PaymentNetwork,
          estimatedUsdc: 0,
          status: "not-required"
        };
      }

      const payload = (await response.json()) as { accepts?: Array<Record<string, unknown>> };
      const requirement = selectRequirement(
        payload.accepts ?? [],
        this.config.x402PaymentNetwork,
        this.config.x402PreferScheme
      );

      if (!requirement) {
        return {
          service,
          path,
          network: this.config.x402PaymentNetwork,
          raw: payload,
          status: "unavailable"
        };
      }

      const decimals = Number((requirement.extra as Record<string, unknown> | undefined)?.decimals ?? 6);
      const maxAmountRequired = String(requirement.maxAmountRequired ?? "0");
      return {
        service,
        path,
        network: this.config.x402PaymentNetwork,
        scheme: String(requirement.scheme ?? undefined),
        maxAmountRequired,
        decimals,
        estimatedUsdc: Number(maxAmountRequired) / 10 ** decimals,
        raw: requirement,
        status: "quoted"
      };
    } catch (error) {
      return {
        service,
        path,
        network: this.config.x402PaymentNetwork,
        estimatedUsdc: fallbackUsdc,
        raw: { error: error instanceof Error ? error.message : String(error) },
        status: "unavailable"
      };
    }
  }
}

function selectRequirement(
  accepts: Array<Record<string, unknown>>,
  network: PaymentNetwork,
  preferScheme: string
): Record<string, unknown> | undefined {
  const matches = accepts.filter((item) => item.network === network);
  return matches.find((item) => item.scheme === preferScheme) ?? matches[0];
}
