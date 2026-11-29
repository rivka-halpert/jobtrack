/**
 * Only allow same-origin relative paths as post-login redirect targets.
 * Blocks open redirects such as `//evil.com`, `/\evil.com`, `https://evil.com`.
 */
export function safeNextPath(next: unknown, fallback = "/"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\r\n\t]/.test(next)) return fallback;
  if (next.length > 500) return fallback;
  return next;
}
