export type AiTier = "quality" | "economy";

/** Small, inexpensive model for the "economy" tier. */
export const ECONOMY_MODEL = "claude-haiku-5-5";

export function modelForTier(tier: string, qualityModel: string): string {
  return tier === "economy" ? ECONOMY_MODEL : qualityModel;
}

/**
 * Whether a single user-initiated action should call the AI.
 * - Never without a configured provider (no key → no paid calls, no errors).
 * - The per-action checkbox wins; when absent, the user's saved default applies.
 */
export function shouldUseAi(input: { configured: boolean; requested: boolean | undefined; defaultEnabled: boolean }): boolean {
  if (!input.configured) return false;
  return input.requested ?? input.defaultEnabled;
}

/**
 * Reads the per-action checkbox. Forms send `use_ai_field=1` alongside the checkbox,
 * so an unchecked box (absent from FormData) is distinguishable from "no checkbox shown".
 */
export function readUseAi(formData: FormData): boolean | undefined {
  if (formData.get("use_ai_field") !== "1") return undefined;
  return formData.get("use_ai") === "on";
}
