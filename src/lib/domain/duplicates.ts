/** Tracking parameters that don't identify a job posting. */
const TRACKING_PARAMS = /^(utm_.*|ref|refid|trk|trackingid|src|source|fbclid|gclid|lipi|originalsubdomain|currentjobid|eboid|from)$/i;

/**
 * Canonical form of a job URL used for duplicate detection:
 * lowercase host without "www.", no hash, no tracking params, no trailing slash.
 * LinkedIn job URLs are reduced to their numeric job id.
 */
export function normalizeJobUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^[a-z]{2}\.linkedin\.com$/, "linkedin.com");

  if (host === "linkedin.com") {
    const viewId = url.pathname.match(/\/jobs\/view\/(?:[^/]*?-)?(\d+)/)?.[1];
    const currentId = url.searchParams.get("currentJobId");
    const id = viewId ?? currentId;
    if (id) return `linkedin.com/jobs/view/${id}`;
  }

  const params = [...url.searchParams.entries()]
    .filter(([k]) => !TRACKING_PARAMS.test(k))
    .sort(([a], [b]) => a.localeCompare(b));
  const query = params.length ? `?${new URLSearchParams(params).toString()}` : "";
  const path = url.pathname.replace(/\/+$/, "") || "";
  return `${host}${path}${query}`;
}

/** Lowercase, strip punctuation/extra spaces; keeps Hebrew letters. */
export function normalizeText(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[֑-ׇ]/g, "") // Hebrew niqqud
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export interface DuplicateCandidate {
  id: string;
  title: string;
  company_id: string;
  company_name: string;
  url_normalized: string | null;
  status: string;
}

export interface DuplicateMatch extends DuplicateCandidate {
  reason: "url" | "title_company";
}

export function findDuplicates(
  input: { title: string; company_id: string | null; company_name: string | null; url: string | null },
  existing: DuplicateCandidate[],
  excludeId?: string,
): DuplicateMatch[] {
  const url = normalizeJobUrl(input.url);
  const title = normalizeText(input.title);
  const companyName = normalizeText(input.company_name);
  const matches: DuplicateMatch[] = [];
  for (const job of existing) {
    if (job.id === excludeId) continue;
    if (url && job.url_normalized && job.url_normalized === url) {
      matches.push({ ...job, reason: "url" });
      continue;
    }
    const sameCompany =
      (input.company_id && job.company_id === input.company_id) ||
      (companyName && normalizeText(job.company_name) === companyName);
    if (sameCompany && title && normalizeText(job.title) === title) {
      matches.push({ ...job, reason: "title_company" });
    }
  }
  return matches;
}
