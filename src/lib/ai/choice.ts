import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { getServerEnv } from "@/lib/env";
import { modelForTier, shouldUseAi } from "@/lib/domain/ai-choice";
import { isAiConfigured } from "./index";

export interface AiChoice {
  model: string;
}

export async function getAiPreferences(supabase: SupabaseServerClient, userId: string) {
  const { data } = await supabase
    .from("user_settings")
    .select("ai_enabled, ai_model_tier")
    .eq("user_id", userId)
    .maybeSingle();
  return { enabled: data?.ai_enabled ?? true, tier: data?.ai_model_tier ?? "quality" };
}

/** Resolve whether (and with which model) this action may call the AI. null = don't. */
export async function resolveAiChoice(
  supabase: SupabaseServerClient,
  userId: string,
  requested: boolean | undefined,
): Promise<AiChoice | null> {
  const configured = isAiConfigured();
  if (!configured) return null;
  const prefs = await getAiPreferences(supabase, userId);
  if (!shouldUseAi({ configured, requested, defaultEnabled: prefs.enabled })) return null;
  return { model: modelForTier(prefs.tier, getServerEnv().AI_MODEL) };
}
