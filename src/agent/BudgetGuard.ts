import type { PaymentQuote, ServiceReceipt } from "../types.js";

export class BudgetGuard {
  private reservedUsdc = 0;
  private spentUsdc = 0;

  constructor(private readonly maxUsdc: number) {}

  reserve(service: string, quote: PaymentQuote, fallbackEstimateUsdc: number): number {
    const estimate = quote.estimatedUsdc ?? fallbackEstimateUsdc;
    const next = this.reservedUsdc + estimate;
    if (next > this.maxUsdc) {
      throw new Error(
        `Budget guard blocked ${service}: estimated ${next.toFixed(6)} USDC exceeds max ${this.maxUsdc.toFixed(6)} USDC`
      );
    }
    this.reservedUsdc = next;
    return estimate;
  }

  record(receipt: ServiceReceipt): void {
    this.spentUsdc += receipt.costUsdc ?? receipt.quote?.estimatedUsdc ?? 0;
  }

  snapshot(): { maxUsdc: number; estimatedUsdc: number; spentUsdc: number } {
    return {
      maxUsdc: roundMoney(this.maxUsdc),
      estimatedUsdc: roundMoney(this.reservedUsdc),
      spentUsdc: roundMoney(this.spentUsdc)
    };
  }
}

function roundMoney(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
