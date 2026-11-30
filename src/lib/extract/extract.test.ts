import { describe, expect, it } from "vitest";
import { isAllowedUrlShape, isPrivateAddress } from "./ssrf";
import { detectBlockedPage, parseJsonLdJob, readablePage } from "./html";
import { guessSource, isPartial, mergeFields } from "./job";

describe("SSRF protection", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.16.0.5", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "blocks private address %s",
    (ip) => expect(isPrivateAddress(ip)).toBe(true),
  );
  it.each(["8.8.8.8", "151.101.1.69", "2606:4700::1111"])("allows public address %s", (ip) => expect(isPrivateAddress(ip)).toBe(false));

  it("rejects dangerous URL shapes", () => {
    expect(isAllowedUrlShape("file:///etc/passwd")).toBeNull();
    expect(isAllowedUrlShape("http://localhost:3000/")).toBeNull();
    expect(isAllowedUrlShape("http://127.0.0.1/admin")).toBeNull();
    expect(isAllowedUrlShape("http://user:pass@example.com/")).toBeNull();
    expect(isAllowedUrlShape("http://example.com:6379/")).toBeNull();
    expect(isAllowedUrlShape("http://metadata.google.internal/")).toBeNull();
    expect(isAllowedUrlShape("https://www.linkedin.com/jobs/view/123")?.hostname).toBe("www.linkedin.com");
  });
});

const jobPostingHtml = `<!doctype html><html><head>
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"x"},{
 "@type":"JobPosting","title":"Senior Frontend Engineer","datePosted":"2026-11-20T10:00:00Z",
 "description":"<p>Build great UIs.</p><ul><li>React</li><li>TypeScript</li></ul>",
 "hiringOrganization":{"@type":"Organization","name":"Acme Ltd"},
 "jobLocation":{"@type":"Place","address":{"addressLocality":"Tel Aviv","addressCountry":"IL"}},
 "jobLocationType":"TELECOMMUTE",
 "baseSalary":{"@type":"MonetaryAmount","currency":"ils","value":{"minValue":25000,"maxValue":32000}}}]}</script>
</head><body><nav>menu</nav><main><h1>Senior Frontend Engineer</h1><p>Join us</p></main><script>evil()</script></body></html>`;

describe("HTML parsing", () => {
  it("parses schema.org JobPosting JSON-LD inside @graph", () => {
    expect(parseJsonLdJob(jobPostingHtml)).toEqual({
      title: "Senior Frontend Engineer",
      company: "Acme Ltd",
      location: "Tel Aviv, IL",
      description: expect.stringContaining("• React"),
      published_at: "2026-11-20",
      work_arrangement: "remote",
      salary_min: 25000,
      salary_max: 32000,
      salary_currency: "ILS",
    });
  });

  it("ignores malformed JSON-LD and pages without postings", () => {
    expect(parseJsonLdJob('<script type="application/ld+json">{broken</script>')).toBeNull();
    expect(parseJsonLdJob("<html><body>hi</body></html>")).toBeNull();
  });

  it("extracts readable main text without scripts or navigation", () => {
    const r = readablePage(jobPostingHtml);
    expect(r.text).toContain("Join us");
    expect(r.text).not.toContain("evil");
    expect(r.text).not.toContain("menu");
  });

  it("detects login walls and bot challenges served with HTTP 200", () => {
    expect(detectBlockedPage('<div class="authwall">Sign in to view</div>')).toBe("auth_required");
    expect(detectBlockedPage("<title>Just a moment...</title><div id='cf-chl-widget'>")).toBe("blocked");
    expect(detectBlockedPage(jobPostingHtml)).toBeNull();
  });
});

describe("field merging", () => {
  it("prefers page structured data, lets AI fill gaps, validates formats", () => {
    const merged = mergeFields(
      { title: "Dev", company: "Acme", location: null, description: "struct desc", published_at: null, work_arrangement: null, salary_min: null, salary_max: null, salary_currency: null },
      { title: "AI title", company: "AI co", location: "חיפה", work_arrangement: "hybrid", description: "AI desc", requirements: "React", salary_min: null, salary_max: null, salary_currency: "₪", category: "Frontend", published_at: "yesterday" },
      "https://il.linkedin.com/jobs/view/1",
    );
    expect(merged).toMatchObject({
      title: "Dev",
      new_company_name: "Acme",
      location: "חיפה",
      work_arrangement: "hybrid",
      description: "AI desc",
      requirements: "React",
      salary_currency: null, // "₪" is not an ISO code
      published_at: null, // not YYYY-MM-DD
      source: "linkedin",
    });
    expect(isPartial(merged)).toBe(false);
  });

  it("guesses the source from the host", () => {
    expect(guessSource("https://www.alljobs.co.il/x")).toBe("alljobs");
    expect(guessSource("https://boards.greenhouse.io/acme/jobs/1")).toBe("company_website");
    expect(guessSource(null)).toBeNull();
  });
});
