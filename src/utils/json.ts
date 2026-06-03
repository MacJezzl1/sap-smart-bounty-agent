import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { redactSecrets } from "./redact.js";

export async function writeJsonFile(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(redactSecrets(value), null, 2)}\n`, "utf8");
}

export async function writeTextFile(path: string, value: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, value, "utf8");
}
