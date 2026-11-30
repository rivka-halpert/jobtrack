"use server";

import { requireUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { handleActionError } from "@/lib/action-utils";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { validateUpload } from "@/lib/files/validate";
import { extractFromFile, extractFromText, extractFromUrl, type ExtractResult } from "@/lib/extract/job";
import { isHttpUrl } from "@/lib/validation/common";

type Outcome = { fields: Extract<ExtractResult, { ok: true }>["fields"]; usedAi: boolean; partial: boolean };

function toResult(r: ExtractResult): ActionResult<Outcome> {
  return r.ok ? ok({ fields: r.fields, usedAi: r.usedAi, partial: r.partial }) : fail(r.reason);
}

/**
 * Extraction never writes to the database: it returns pre-fill values that the
 * user reviews, edits and explicitly saves through the normal job form.
 */
export async function extractJobAction(_prev: unknown, formData: FormData): Promise<ActionResult<Outcome>> {
  try {
    const user = await requireUser();
    if (!rateLimit(`extract:${user.id}`, LIMITS.extract.limit, LIMITS.extract.windowMs).allowed) return fail("rate_limited");

    const mode = formData.get("mode");
    if (mode === "url") {
      const url = String(formData.get("url") ?? "").trim();
      if (!isHttpUrl(url) || url.length > 2000) return fail("invalid_url");
      return toResult(await extractFromUrl(url));
    }
    if (mode === "text") {
      const text = String(formData.get("text") ?? "");
      if (text.length > 100_000) return fail("too_large");
      const url = String(formData.get("url") ?? "").trim();
      return toResult(await extractFromText(text, isHttpUrl(url) ? url : null));
    }
    if (mode === "file") {
      const file = formData.get("file");
      const v = await validateUpload(file instanceof File ? file : null, ["pdf", "docx", "png", "jpeg", "txt"]);
      if (!v.ok) return fail(v.error === "fileTooLarge" ? "too_large" : v.error === "fileEmpty" ? "empty" : "unsupported");
      return toResult(await extractFromFile(v.kind, v.bytes));
    }
    return fail("unsupported");
  } catch (err) {
    return handleActionError("jobs.extract", err);
  }
}
