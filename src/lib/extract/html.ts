import * as cheerio from "cheerio";

export interface StructuredJob {
  title: string | null;
  company: string | null;
  location: string | null;
  description: string | null;
  published_at: string | null;
  work_arrangement: "remote" | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
}

function htmlToText(html: string): string {
  const $ = cheerio.load(`<div>${html}</div>`);
  $("br").replaceWith("\n");
  $("p, li, div, h1, h2, h3, h4").each((_, el) => {
    $(el).append("\n");
  });
  $("li").each((_, el) => {
    $(el).prepend("• ");
  });
  return $.root().text().replace(/\n{3,}/g, "\n\n").replace(/[ \t]+/g, " ").trim();
}

type Json = Record<string, unknown>;

function findJobPosting(node: unknown): Json | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const found = findJobPosting(n);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Json;
  const type = obj["@type"];
  if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) return obj;
  if (obj["@graph"]) return findJobPosting(obj["@graph"]);
  return null;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Parse schema.org JobPosting JSON-LD (used by LinkedIn, Indeed, Greenhouse, Lever, Comeet …). */
export function parseJsonLdJob(html: string): StructuredJob | null {
  const $ = cheerio.load(html);
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    let data: unknown;
    try {
      data = JSON.parse($(el).contents().text());
    } catch {
      continue;
    }
    const job = findJobPosting(data);
    if (!job) continue;
    const org = job.hiringOrganization as Json | string | undefined;
    const company = typeof org === "string" ? str(org) : str(org?.name);
    const locRaw = Array.isArray(job.jobLocation) ? job.jobLocation[0] : job.jobLocation;
    const address = (locRaw as Json | undefined)?.address as Json | string | undefined;
    const location =
      typeof address === "string"
        ? str(address)
        : [str(address?.addressLocality), str(address?.addressRegion), str(address?.addressCountry)]
            .filter(Boolean)
            .join(", ") || null;
    const salary = job.baseSalary as Json | undefined;
    const value = salary?.value as Json | number | undefined;
    const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() && !Number.isNaN(Number(v)) ? Number(v) : null);
    const date = str(job.datePosted);
    return {
      title: str(job.title),
      company,
      location,
      description: str(job.description) ? htmlToText(String(job.description)) : null,
      published_at: date && /^\d{4}-\d{2}-\d{2}/.test(date) ? date.slice(0, 10) : null,
      work_arrangement: job.jobLocationType === "TELECOMMUTE" ? "remote" : null,
      salary_min: typeof value === "object" ? num(value?.minValue ?? value?.value) : num(value),
      salary_max: typeof value === "object" ? num(value?.maxValue ?? value?.value) : num(value),
      salary_currency: str(salary?.currency)?.toUpperCase() ?? null,
    };
  }
  return null;
}

/** Readable text of a page (scripts, navigation and chrome removed), plus OpenGraph metadata. */
export function readablePage(html: string): { text: string; title: string | null; siteName: string | null } {
  const $ = cheerio.load(html);
  const title = str($('meta[property="og:title"]').attr("content")) ?? str($("title").first().text());
  const siteName = str($('meta[property="og:site_name"]').attr("content"));
  $("script, style, noscript, svg, nav, header, footer, iframe, form, [aria-hidden='true']").remove();
  const root = $("main").length ? $("main").first() : $("article").length ? $("article").first() : $("body");
  const text = htmlToText(root.html() ?? "");
  return { text, title, siteName };
}

/** Pages that are a login wall or a bot challenge even though they return HTTP 200. */
export function detectBlockedPage(html: string): "auth_required" | "blocked" | null {
  const sample = html.slice(0, 200_000).toLowerCase();
  if (/(captcha|cf-chl|challenge-platform|are you a robot|verify you are human|access denied|perimeterx|px-captcha)/.test(sample)) {
    return "blocked";
  }
  if (/(authwall|sign in to view|log in to view|join to view|please log in|התחברו כדי)/.test(sample)) {
    return "auth_required";
  }
  return null;
}
