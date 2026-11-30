"use server";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { handleActionError } from "@/lib/action-utils";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { validateUpload } from "@/lib/files/validate";
import { extractFromFile, extractFromText, extractFromUrl, type ExtractResult } from "@/lib/extract/job";
import { isHttpUrl } from "@/lib/validation/common";
import { readUseAi } from "@/lib/domain/ai-choice";
import { resolveAiChoice } from "@/lib/ai/choice";

type Outcome = Pick<Extract<ExtractResult, { ok: true }>, "fields" | "method" | "partial">;

function toResult(r: ExtractResult): ActionResult<Outcome> {
  return r.ok ? ok({ fields: r.fields, method: r.method, partial: r.partial }) : fail(r.reason);
}

/**
 * Extraction never writes to the database: it returns pre-fill values that the
 * user reviews, edits and explicitly saves through the normal job form.
 * AI is used only if the user ticked "use AI" for this action (and a key is configured).
 */
export async function extractJobAction(_prev: unknown, formData: FormData): Promise<ActionResult<Outcome>> {
  try {
    const user = await requireUser();
    if (!rateLimit(`extract:${user.id}`, LIMITS.extract.limit, LIMITS.extract.windowMs).allowed) return fail("rate_limited");

    const supabase = await createClient();
    const ai = await resolveAiChoice(supabase, user.id, readUseAi(formData));
    if (ai && !rateLimit(`ai:${user.id}`, LIMITS.ai.limit, LIMITS.ai.windowMs).allowed) return fail("rate_limited");

    const mode = formData.get("mode");
    if (mode === "url") {
      const url = String(formData.get("url") ?? "").trim();
      if (!isHttpUrl(url) || url.length > 2000) return fail("invalid_url");
      return toResult(await extractFromUrl(url, ai));
    }
    if (mode === "text") {
      const text = String(formData.get("text") ?? "");
      if (text.length > 100_000) return fail("too_large");
      const url = String(formData.get("url") ?? "").trim();
      return toResult(await extractFromText(text, isHttpUrl(url) ? url : null, ai));
    }
    if (mode === "file") {
      const file = formData.get("file");
      const v = await validateUpload(file instanceof File ? file : null, ["pdf", "docx", "png", "jpeg", "txt"]);
      if (!v.ok) return fail(v.error === "fileTooLarge" ? "too_large" : v.error === "fileEmpty" ? "empty" : "unsupported");
      return toResult(await extractFromFile(v.kind, v.bytes, ai));
    }
    return fail("unsupported");
  } catch (err) {
    return handleActionError("jobs.extract", err);
  }
}
