const SECRET_KEY_PATTERN = /(token|secret|private|key|authorization|x-payment|api[_-]?key)/i;

export function redactSecrets<T>(value: T): T {
  return walk(value) as T;
}

function walk(value: unknown, keyName = ""): unknown {
  if (value == null) return value;
  if (typeof value === "string") {
    if (SECRET_KEY_PATTERN.test(keyName) || looksLikeSecret(value)) {
      return redactString(value);
    }
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => walk(item, keyName));
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
        key,
        SECRET_KEY_PATTERN.test(key) ? redactString(String(nested)) : walk(nested, key)
      ])
    );
  }
  return value;
}

function looksLikeSecret(value: string): boolean {
  return /^(sk-|gho_|0x[a-fA-F0-9]{64}$)/.test(value) || value.length > 120;
}

function redactString(value: string): string {
  if (!value) return "";
  if (value.length <= 8) return "[redacted]";
  return `${value.slice(0, 4)}...[redacted]...${value.slice(-4)}`;
}
