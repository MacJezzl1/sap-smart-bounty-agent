import { describe, expect, it } from "vitest";
import { redactSecrets } from "../src/utils/redact.js";

describe("redactSecrets", () => {
  it("redacts secret-looking fields", () => {
    const output = redactSecrets({
      token: "sk-1234567890abcdef",
      nested: { normal: "visible" }
    });

    expect(output.token).toContain("[redacted]");
    expect(output.nested.normal).toBe("visible");
  });
});
