import { describe, expect, it } from "vitest";
import { BudgetGuard } from "../src/agent/BudgetGuard.js";

describe("BudgetGuard", () => {
  it("blocks spend above the max budget", () => {
    const guard = new BudgetGuard(0.05);
    guard.reserve("search", { service: "search", path: "/x", network: "base", estimatedUsdc: 0.02, status: "dry-run" }, 0.02);
    expect(() =>
      guard.reserve("image", { service: "image", path: "/x", network: "base", estimatedUsdc: 0.1, status: "dry-run" }, 0.1)
    ).toThrow(/Budget guard blocked/);
  });
});
