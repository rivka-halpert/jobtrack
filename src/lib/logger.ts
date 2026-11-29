/**
 * Minimal structured logger. Redacts keys that may hold sensitive data.
 * NEVER pass CV text, passwords, tokens or API keys — redaction is a safety net, not a licence.
 */
const SENSITIVE = /pass(word)?|token|secret|key|authorization|cookie|cv_?text|content|body|text/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[depth]";
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SENSITIVE.test(k) ? "[redacted]" : redact(v, depth + 1);
    }
    return out;
  }
  if (typeof value === "string" && value.length > 300) return `${value.slice(0, 300)}…`;
  return value;
}

function errorInfo(err: unknown) {
  if (err instanceof Error) return { name: err.name, message: err.message.slice(0, 300) };
  if (err && typeof err === "object" && "code" in err) {
    const e = err as { code?: unknown; message?: unknown };
    return { code: e.code, message: typeof e.message === "string" ? e.message.slice(0, 300) : undefined };
  }
  return { message: String(err).slice(0, 300) };
}

export const logger = {
  info(event: string, ctx?: Record<string, unknown>) {
    console.info(JSON.stringify({ level: "info", event, ...(redact(ctx ?? {}) as object) }));
  },
  warn(event: string, ctx?: Record<string, unknown>) {
    console.warn(JSON.stringify({ level: "warn", event, ...(redact(ctx ?? {}) as object) }));
  },
  error(event: string, err: unknown, ctx?: Record<string, unknown>) {
    console.error(
      JSON.stringify({ level: "error", event, error: errorInfo(err), ...(redact(ctx ?? {}) as object) }),
    );
  },
};

export { redact as _redactForTests };
