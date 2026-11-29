import { describe, expect, it } from "vitest";
import { findDuplicates, normalizeJobUrl, normalizeText } from "./duplicates";
import { daysSince, planFollowUps, reminderBucket } from "./followups";

describe("normalizeJobUrl", () => {
  it("strips tracking params, www, hash and trailing slash", () => {
    expect(normalizeJobUrl("https://www.Example.com/jobs/123/?utm_source=x&b=2&a=1#apply")).toBe(
      "example.com/jobs/123?a=1&b=2",
    );
  });

  it("reduces LinkedIn URLs to the job id", () => {
    expect(normalizeJobUrl("https://il.linkedin.com/jobs/view/frontend-developer-at-acme-4012345678?trk=abc")).toBe(
      "linkedin.com/jobs/view/4012345678",
    );
    expect(normalizeJobUrl("https://www.linkedin.com/jobs/collections/recommended/?currentJobId=4012345678")).toBe(
      "linkedin.com/jobs/view/4012345678",
    );
  });

  it("rejects non-http URLs", () => {
    expect(normalizeJobUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeJobUrl("not a url")).toBeNull();
    expect(normalizeJobUrl(null)).toBeNull();
  });
});

describe("normalizeText", () => {
  it("ignores case, punctuation and Hebrew niqqud", () => {
    expect(normalizeText("  Full-Stack  Developer! ")).toBe("full stack developer");
    expect(normalizeText("מְפַתֵּחַ תוכנה")).toBe("מפתח תוכנה");
  });
});

describe("findDuplicates", () => {
  const existing = [
    { id: "1", title: "Frontend Developer", company_id: "c1", company_name: "Acme", url_normalized: "acme.com/jobs/1", status: "applied" },
    { id: "2", title: "Backend Developer", company_id: "c2", company_name: "Globex", url_normalized: null, status: "saved" },
  ];

  it("matches on normalized URL", () => {
    const m = findDuplicates({ title: "x", company_id: null, company_name: null, url: "https://www.acme.com/jobs/1?utm_medium=y" }, existing);
    expect(m.map((d) => [d.id, d.reason])).toEqual([["1", "url"]]);
  });

  it("matches on same title at same company (by id or by name)", () => {
    expect(findDuplicates({ title: "frontend developer", company_id: "c1", company_name: null, url: null }, existing)[0]?.reason).toBe(
      "title_company",
    );
    expect(findDuplicates({ title: "Backend developer", company_id: null, company_name: "globex", url: null }, existing)).toHaveLength(1);
  });

  it("does not match the job being edited or different companies", () => {
    expect(findDuplicates({ title: "Frontend Developer", company_id: "c1", company_name: null, url: null }, existing, "1")).toEqual([]);
    expect(findDuplicates({ title: "Frontend Developer", company_id: "c2", company_name: null, url: null }, existing)).toEqual([]);
  });
});

describe("planFollowUps", () => {
  it("plans default 3/5/7 day reminders at a fixed hour", () => {
    const plan = planFollowUps("2026-12-01", [7, 3, 5, 3], new Date("2026-12-01T12:00:00Z"));
    expect(plan).toEqual([
      { offset_days: 3, due_at: "2026-12-04T07:00:00.000Z" },
      { offset_days: 5, due_at: "2026-12-06T07:00:00.000Z" },
      { offset_days: 7, due_at: "2026-12-08T07:00:00.000Z" },
    ]);
  });

  it("collapses past reminders into one actionable reminder", () => {
    const plan = planFollowUps("2026-11-01", [3, 5, 7, 30], new Date("2026-11-20T12:00:00Z"));
    expect(plan.map((p) => p.offset_days)).toEqual([7, 30]);
  });

  it("returns nothing without an application date or with invalid intervals", () => {
    expect(planFollowUps(null, [3])).toEqual([]);
    expect(planFollowUps("2026-12-01", [0, -1, 200])).toEqual([]);
  });
});

describe("reminderBucket / daysSince", () => {
  const now = new Date("2026-12-01T10:00:00Z"); // 12:00 in Israel
  it("buckets by Israel calendar day", () => {
    expect(reminderBucket({ status: "pending", due_at: "2026-11-30T10:00:00Z" }, now)).toBe("overdue");
    expect(reminderBucket({ status: "pending", due_at: "2026-12-01T15:00:00Z" }, now)).toBe("today");
    expect(reminderBucket({ status: "pending", due_at: "2026-12-03T10:00:00Z" }, now)).toBe("upcoming");
    expect(reminderBucket({ status: "done", due_at: "2026-11-30T10:00:00Z" }, now)).toBe("completed");
  });

  it("counts whole days since a date", () => {
    expect(daysSince("2026-11-24", now)).toBe(7);
    expect(daysSince("2026-12-05", now)).toBe(0);
    expect(daysSince(null, now)).toBeNull();
  });
});
