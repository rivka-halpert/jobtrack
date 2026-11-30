import { afterEach, describe, expect, it } from "vitest";
import { ECONOMY_MODEL, modelForTier, readUseAi, shouldUseAi } from "./ai-choice";
import { extractFromText } from "@/lib/extract/job";
import { MockAiProvider } from "@/lib/ai/mock";
import { setAiProviderForTests } from "@/lib/ai";

describe("shouldUseAi", () => {
  it("never uses AI without a configured key, even if requested", () => {
    expect(shouldUseAi({ configured: false, requested: true, defaultEnabled: true })).toBe(false);
  });
  it("the per-action checkbox overrides the saved default", () => {
    expect(shouldUseAi({ configured: true, requested: false, defaultEnabled: true })).toBe(false);
    expect(shouldUseAi({ configured: true, requested: true, defaultEnabled: false })).toBe(true);
  });
  it("falls back to the saved default when no checkbox was shown", () => {
    expect(shouldUseAi({ configured: true, requested: undefined, defaultEnabled: false })).toBe(false);
    expect(shouldUseAi({ configured: true, requested: undefined, defaultEnabled: true })).toBe(true);
  });
});

describe("readUseAi", () => {
  it("distinguishes unchecked from absent", () => {
    const absent = new FormData();
    expect(readUseAi(absent)).toBeUndefined();
    const unchecked = new FormData();
    unchecked.set("use_ai_field", "1");
    expect(readUseAi(unchecked)).toBe(false);
    unchecked.set("use_ai", "on");
    expect(readUseAi(unchecked)).toBe(true);
  });
});

describe("modelForTier", () => {
  it("maps economy to Haiku and quality to the configured model", () => {
    expect(modelForTier("economy", "claude-opus-5-5")).toBe(ECONOMY_MODEL);
    expect(modelForTier("quality", "claude-opus-5-5")).toBe("claude-opus-5-5");
  });
});

describe("extraction honours the choice", () => {
  afterEach(() => setAiProviderForTests(null));
  const posting = "Backend Developer\nGlobex\nWe build payment systems in Go.";

  it("without AI: no model call, text becomes the description", async () => {
    const mock = new MockAiProvider();
    setAiProviderForTests(mock);
    const r = await extractFromText(posting, null, null);
    expect(mock.calls).toHaveLength(0);
    expect(r).toMatchObject({ ok: true, method: "text", partial: true, fields: { description: posting } });
  });

  it("with AI: calls the provider and marks the result as AI", async () => {
    const mock = new MockAiProvider();
    setAiProviderForTests(mock);
    const r = await extractFromText(posting, null, { model: ECONOMY_MODEL });
    expect(mock.calls).toHaveLength(1);
    expect(r).toMatchObject({ ok: true, method: "ai", fields: { title: "Backend Developer", new_company_name: "Globex" } });
  });
});
