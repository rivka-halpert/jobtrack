import "server-only";
import { getServerEnv } from "@/lib/env";
import { AnthropicProvider } from "./anthropic";
import { MockAiProvider } from "./mock";
import { AiNotConfiguredError, type AiProvider } from "./types";

let override: AiProvider | null = null;

/** Tests may inject a provider. */
export function setAiProviderForTests(p: AiProvider | null) {
  override = p;
}

export function isAiConfigured(): boolean {
  const env = getServerEnv();
  if (env.AI_PROVIDER === "mock") return true;
  return env.AI_PROVIDER === "anthropic" && Boolean(env.ANTHROPIC_API_KEY);
}

/** @param model overrides AI_MODEL (e.g. the user's "economy" tier). */
export function getAiProvider(model?: string): AiProvider {
  if (override) return override;
  const env = getServerEnv();
  if (env.AI_PROVIDER === "mock") return new MockAiProvider();
  if (env.AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    return new AnthropicProvider(env.ANTHROPIC_API_KEY, model ?? env.AI_MODEL);
  }
  throw new AiNotConfiguredError();
}

export * from "./types";
