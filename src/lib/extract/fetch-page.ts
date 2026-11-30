import "server-only";
import { lookup } from "node:dns/promises";
import { isAllowedUrlShape, isPrivateAddress } from "./ssrf";

export type FetchFailure = "invalid_url" | "blocked" | "auth_required" | "not_found" | "timeout" | "too_large" | "unsupported" | "network";

const MAX_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 10_000;

async function assertPublicHost(url: URL) {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(host, { all: true, verbatim: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("private_address");
  }
}

/**
 * Fetch a user-supplied public web page safely:
 * scheme/host checks, DNS resolution to public IPs only (re-checked on every redirect),
 * bounded redirects, timeout and size cap, HTML only.
 */
export async function fetchPublicPage(
  raw: string,
): Promise<{ ok: true; html: string; finalUrl: string } | { ok: false; reason: FetchFailure }> {
  const first = isAllowedUrlShape(raw);
  if (!first) return { ok: false, reason: "invalid_url" };
  let url: URL = first;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      try {
        await assertPublicHost(url);
      } catch {
        return { ok: false, reason: "invalid_url" };
      }
      const res: Response = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; JobTrack/1.0; personal job tracker)",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "he-IL,he;q=0.9,en;q=0.8",
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const loc: string | null = res.headers.get("location");
        const next: URL | null = loc ? isAllowedUrlShape(new URL(loc, url).toString()) : null;
        if (!next) return { ok: false, reason: "invalid_url" };
        url = next;
        continue;
      }
      if (res.status === 401 || res.status === 407) return { ok: false, reason: "auth_required" };
      if (res.status === 403 || res.status === 429 || res.status === 999 || res.status === 503) return { ok: false, reason: "blocked" };
      if (res.status === 404 || res.status === 410) return { ok: false, reason: "not_found" };
      if (!res.ok) return { ok: false, reason: "network" };

      const type = res.headers.get("content-type") ?? "";
      if (!/text\/html|application\/xhtml/i.test(type)) return { ok: false, reason: "unsupported" };
      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > MAX_BYTES) return { ok: false, reason: "too_large" };

      const reader = res.body?.getReader();
      if (!reader) return { ok: false, reason: "network" };
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BYTES) {
          await reader.cancel();
          return { ok: false, reason: "too_large" };
        }
        chunks.push(value);
      }
      const html = new TextDecoder("utf-8").decode(Buffer.concat(chunks));
      return { ok: true, html, finalUrl: url.toString() };
    }
    return { ok: false, reason: "network" };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") return { ok: false, reason: "timeout" };
    return { ok: false, reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}
