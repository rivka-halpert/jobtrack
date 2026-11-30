import "server-only";
import { getAiProvider, AiNotConfiguredError, AiOutputError, type AiAttachment } from "@/lib/ai";
import { extractedJobSchema, type ExtractedJob } from "@/lib/ai/schemas";
import { JOB_EXTRACTION_SYSTEM, jobExtractionPrompt } from "@/lib/ai/prompts";
import type { FileKind } from "@/lib/files/validate";
import { detectBlockedPage, parseJsonLdJob, readablePage, type StructuredJob } from "./html";
import { fetchPublicPage, type FetchFailure } from "./fetch-page";
import { docxToText, pdfToText } from "./documents";

export type ExtractFailure = FetchFailure | "empty" | "ai_not_configured" | "ai_failed" | "ocr_requires_ai";

/** Pre-fill values for the editable job form. Nothing here is ever saved automatically. */
export interface ExtractedFields {
  title: string | null;
  new_company_name: string | null;
  location: string | null;
  work_arrangement: "onsite" | "hybrid" | "remote" | null;
  description: string | null;
  requirements: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  category: string | null;
  published_at: string | null;
  url: string | null;
  source: string | null;
}

export type ExtractResult =
  | { ok: true; fields: ExtractedFields; method: ExtractMethod; partial: boolean }
  | { ok: false; reason: ExtractFailure };

export function guessSource(url: string | null): string | null {
  if (!url) return null;
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  const map: [RegExp, string][] = [
    [/linkedin\.com$/, "linkedin"],
    [/alljobs\.co\.il$/, "alljobs"],
    [/drushim\.co\.il$/, "drushim"],
    [/indeed\./, "indeed"],
    [/glassdoor\./, "glassdoor"],
    [/facebook\.com$/, "facebook"],
    [/(comeet|greenhouse|lever|workable|smartrecruiters|ashbyhq)\./, "company_website"],
  ];
  return map.find(([re]) => re.test(host))?.[1] ?? "company_website";
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Merge: AI fills gaps; structured data (machine-readable, from the page itself) wins when present. */
export function mergeFields(structured: StructuredJob | null, ai: ExtractedJob | null, url: string | null): ExtractedFields {
  const pick = <T>(a: T | null | undefined, b: T | null | undefined) => (a ?? b ?? null) as T | null;
  const published = pick(structured?.published_at, ai?.published_at);
  const currency = pick(structured?.salary_currency, ai?.salary_currency)?.toUpperCase() ?? null;
  return {
    title: pick(structured?.title, ai?.title),
    new_company_name: pick(structured?.company, ai?.company),
    location: pick(structured?.location, ai?.location),
    work_arrangement: pick(structured?.work_arrangement, ai?.work_arrangement),
    description: pick(ai?.description, structured?.description),
    requirements: ai?.requirements ?? null,
    salary_min: pick(structured?.salary_min, ai?.salary_min),
    salary_max: pick(structured?.salary_max, ai?.salary_max),
    salary_currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : null,
    category: ai?.category ?? null,
    published_at: published && ISO_DATE.test(published) ? published : null,
    url,
    source: guessSource(url),
  };
}

export function isPartial(f: ExtractedFields): boolean {
  return !f.title || !f.new_company_name || !f.description;
}

/** How the pre-fill values were obtained (shown to the user). */
export type ExtractMethod = "ai" | "page" | "text";

/** What the user chose for this action: an AI model, or no AI at all. */
export type AiOption = { model: string } | null;

async function runAi(ai: { model: string }, text: string | null, attachments: AiAttachment[] = [], url: string | null = null): Promise<ExtractedJob> {
  return getAiProvider(ai.model).generateJson({
    system: JOB_EXTRACTION_SYSTEM,
    prompt: jobExtractionPrompt(text, { url }),
    attachments,
    schema: extractedJobSchema,
    maxTokens: 8000,
    effort: "low",
  });
}

function aiFailure(err: unknown): ExtractResult {
  if (err instanceof AiNotConfiguredError) return { ok: false, reason: "ai_not_configured" };
  if (err instanceof AiOutputError) return { ok: false, reason: "ai_failed" };
  throw err;
}

/** Without AI, raw text still helps: it becomes the job description for manual editing. */
function textOnly(text: string, url: string | null, title: string | null = null, company: string | null = null): ExtractResult {
  return {
    ok: true,
    fields: { ...mergeFields(null, null, url), title, new_company_name: company, description: text.slice(0, 20000) || null },
    method: "text",
    partial: true,
  };
}

export async function extractFromText(text: string, url: string | null, ai: AiOption): Promise<ExtractResult> {
  const clean = text.trim();
  if (clean.length < 20) return { ok: false, reason: "empty" };
  if (!ai) return textOnly(clean, url);
  try {
    const out = await runAi(ai, clean, [], url);
    const fields = mergeFields(null, out, url);
    return { ok: true, fields, method: "ai", partial: isPartial(fields) };
  } catch (err) {
    return aiFailure(err);
  }
}

export async function extractFromUrl(rawUrl: string, ai: AiOption): Promise<ExtractResult> {
  const page = await fetchPublicPage(rawUrl);
  if (!page.ok) return page;
  const blocked = detectBlockedPage(page.html);
  const structured = parseJsonLdJob(page.html);
  if (blocked && !structured) return { ok: false, reason: blocked };

  const readable = readablePage(page.html);
  const url = rawUrl;

  if (ai && readable.text.length >= 40) {
    try {
      const contextText = structured
        ? `${readable.text}\n\n[Structured data found on the page]\n${JSON.stringify(structured)}`
        : readable.text;
      const out = await runAi(ai, contextText, [], url);
      const fields = mergeFields(structured, out, url);
      return { ok: true, fields, method: "ai", partial: isPartial(fields) };
    } catch (err) {
      if (!structured) return aiFailure(err);
      // AI failed but the page had structured data: still useful.
    }
  }

  if (structured) {
    const fields = mergeFields(structured, null, url);
    return { ok: true, fields, method: "page", partial: isPartial(fields) };
  }
  if (readable.text.length < 40 && !readable.title) return { ok: false, reason: "empty" };
  return textOnly(readable.text, url, readable.title, readable.siteName);
}

export async function extractFromFile(kind: FileKind, bytes: Uint8Array, ai: AiOption): Promise<ExtractResult> {
  if (kind === "png" || kind === "jpeg") {
    if (!ai) return { ok: false, reason: "ocr_requires_ai" };
    try {
      const out = await runAi(ai, null, [
        { kind: "image", mediaType: kind === "png" ? "image/png" : "image/jpeg", base64: Buffer.from(bytes).toString("base64") },
      ]);
      const fields = mergeFields(null, out, null);
      return { ok: true, fields, method: "ai", partial: isPartial(fields) };
    } catch (err) {
      return aiFailure(err);
    }
  }

  let text = "";
  if (kind === "pdf") text = await pdfToText(bytes).catch(() => "");
  else if (kind === "docx") text = await docxToText(bytes).catch(() => "");
  else if (kind === "txt") text = new TextDecoder().decode(bytes);

  if (text.trim().length >= 20) return extractFromText(text, null, ai);

  // Scanned PDF (no text layer): only the model can read it visually.
  if (kind === "pdf") {
    if (!ai) return { ok: false, reason: "ocr_requires_ai" };
    try {
      const out = await runAi(ai, null, [{ kind: "pdf", base64: Buffer.from(bytes).toString("base64") }]);
      const fields = mergeFields(null, out, null);
      return { ok: true, fields, method: "ai", partial: isPartial(fields) };
    } catch (err) {
      return aiFailure(err);
    }
  }
  return { ok: false, reason: "empty" };
}
