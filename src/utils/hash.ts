import { createHash, randomUUID } from "node:crypto";

export function sha256Text(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function createRunId(prefix = "run"): string {
  return `${prefix}_${randomUUID()}`;
}
