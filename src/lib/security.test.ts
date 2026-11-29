import { beforeEach, describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";
import { isEmailAllowed, parseAllowedEmails } from "./env";
import { _resetRateLimits, rateLimit } from "./rate-limit";
import { _redactForTests } from "./logger";

describe("safeNextPath (open-redirect protection)", () => {
  it.each([
    ["/jobs", "/jobs"],
    ["/jobs/123?tab=cv", "/jobs/123?tab=cv"],
    ["//evil.com", "/"],
    ["/\\evil.com", "/"],
    ["https://evil.com", "/"],
    ["javascript:alert(1)", "/"],
    ["/ok\nSet-Cookie:x", "/"],
    [undefined, "/"],
    [123, "/"],
  ])("%s -> %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });
});

describe("allowed emails", () => {
  it("parses and normalises the list", () => {
    expect(parseAllowedEmails(" A@x.com, b@y.com ,")).toEqual(["a@x.com", "b@y.com"]);
    expect(parseAllowedEmails(undefined)).toEqual([]);
  });

  it("empty list allows any authenticated user", () => {
    expect(isEmailAllowed("someone@x.com", [])).toBe(true);
  });

  it("enforces the list case-insensitively", () => {
    const list = ["owner@x.com"];
    expect(isEmailAllowed("OWNER@x.com", list)).toBe(true);
    expect(isEmailAllowed("other@x.com", list)).toBe(false);
    expect(isEmailAllowed(null, list)).toBe(false);
  });
});

describe("rateLimit", () => {
  beforeEach(() => _resetRateLimits());

  it("blocks after the limit and resets after the window", () => {
    const t0 = 1_000_000;
    expect(rateLimit("k", 2, 1000, t0).allowed).toBe(true);
    expect(rateLimit("k", 2, 1000, t0 + 1).allowed).toBe(true);
    const blocked = rateLimit("k", 2, 1000, t0 + 2);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(998);
    expect(rateLimit("k", 2, 1000, t0 + 1001).allowed).toBe(true);
  });

  it("keys are independent", () => {
    expect(rateLimit("a", 1, 1000, 0).allowed).toBe(true);
    expect(rateLimit("b", 1, 1000, 0).allowed).toBe(true);
    expect(rateLimit("a", 1, 1000, 1).allowed).toBe(false);
  });
});

describe("logger redaction", () => {
  it("redacts sensitive keys recursively", () => {
    const out = _redactForTests({
      password: "x",
      nested: { access_token: "y", ok: 1 },
      cvText: "secret",
      jobId: "abc",
    }) as Record<string, unknown>;
    expect(out.password).toBe("[redacted]");
    expect((out.nested as Record<string, unknown>).access_token).toBe("[redacted]");
    expect((out.nested as Record<string, unknown>).ok).toBe(1);
    expect(out.cvText).toBe("[redacted]");
    expect(out.jobId).toBe("abc");
  });
});
