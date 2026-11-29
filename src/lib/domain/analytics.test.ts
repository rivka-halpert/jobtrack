import { describe, expect, it } from "vitest";
import {
  applicationsOverTime,
  computeAnalytics,
  computeDashboardStats,
  rangeFromPreset,
  type AHistory,
  type AInterview,
  type AJob,
} from "./analytics";

const job = (over: Partial<AJob> & { id: string }): AJob => ({
  status: "applied",
  applied_at: "2026-10-01",
  created_at: "2026-10-01T08:00:00Z",
  source: "linkedin",
  category: null,
  company_id: `c-${over.id}`,
  ...over,
});

const jobs: AJob[] = [
  job({ id: "saved", status: "saved", applied_at: null }),
  job({ id: "waiting", status: "waiting_response", applied_at: "2026-10-01" }),
  job({ id: "ack", status: "application_received", applied_at: "2026-10-02" }),
  job({ id: "interview", status: "technical_interview", applied_at: "2026-10-01", source: "referral", category: "Frontend" }),
  job({ id: "offer", status: "offer", applied_at: "2026-11-01", source: "referral", category: "Frontend" }),
  job({ id: "rejected", status: "rejected", applied_at: "2026-11-05" }),
  job({ id: "withdrawn", status: "withdrawn", applied_at: "2026-11-06" }),
];

const history: AHistory[] = [
  { job_id: "interview", to_status: "initial_contact", changed_at: "2026-10-05T10:00:00Z" }, // 4 days
  { job_id: "interview", to_status: "technical_interview", changed_at: "2026-10-10T10:00:00Z" }, // 9 days
  { job_id: "offer", to_status: "phone_interview", changed_at: "2026-11-03T10:00:00Z" }, // 2 days
  { job_id: "offer", to_status: "offer", changed_at: "2026-11-20T10:00:00Z" },
  { job_id: "rejected", to_status: "rejected", changed_at: "2026-11-11T10:00:00Z" }, // 6 days
  { job_id: "ack", to_status: "application_received", changed_at: "2026-10-02T12:00:00Z" },
];

const interviews: AInterview[] = [{ job_id: "interview", scheduled_at: "2026-12-10T09:00:00Z" }];

describe("computeAnalytics", () => {
  const all = computeAnalytics(jobs, history, interviews, { from: null, to: null });

  it("counts only submitted applications", () => {
    expect(all.totalApplications).toBe(6);
  });

  it("does not treat an automatic acknowledgement as a response", () => {
    // responded: interview, offer, rejected = 3 of 6
    expect(all.responseRate).toBeCloseTo(3 / 6);
  });

  it("computes interview, offer and rejection rates", () => {
    expect(all.interviewRate).toBeCloseTo(2 / 6);
    expect(all.offerRate).toBeCloseTo(1 / 6);
    expect(all.rejectionRate).toBeCloseTo(1 / 6);
  });

  it("computes average days to first response and first interview", () => {
    // response (10:00 UTC = +0.42 day): interview 4.42, offer 2.42, rejected 6.42 → avg 4.4
    expect(all.avgResponseDays).toBe(4.4);
    // first interview: interview 9.42, offer 2.42 → avg 5.9
    expect(all.avgFirstInterviewDays).toBe(5.9);
  });

  it("distinguishes no-response, active, offer, rejected and closed", () => {
    expect(all.breakdown).toEqual({ noResponse: 2, active: 1, offer: 1, rejected: 1, closed: 1 });
  });

  it("groups by source and category", () => {
    const referral = all.bySource.find((r) => r.key === "referral");
    expect(referral).toMatchObject({ applications: 2, responses: 2, interviews: 2, offers: 1, responseRate: 1 });
    const frontend = all.byCategory.find((r) => r.key === "Frontend");
    expect(frontend?.applications).toBe(2);
    expect(all.byCategory.find((r) => r.key === "")?.applications).toBe(4);
  });

  it("builds monthly cohorts", () => {
    expect(all.monthly).toEqual([
      { month: "2026-10", applied: 3, responses: 1, interviews: 1, offers: 0 },
      { month: "2026-11", applied: 3, responses: 2, interviews: 1, offers: 1 },
    ]);
  });

  it("filters by application date range (inclusive)", () => {
    const nov = computeAnalytics(jobs, history, interviews, { from: "2026-11-01", to: "2026-11-05" });
    expect(nov.totalApplications).toBe(2);
    expect(nov.offerRate).toBe(0.5);
  });

  it("returns null rates for an empty range instead of NaN", () => {
    const none = computeAnalytics(jobs, history, interviews, { from: "2030-01-01", to: null });
    expect(none.totalApplications).toBe(0);
    expect(none.responseRate).toBeNull();
    expect(none.avgResponseDays).toBeNull();
  });
});

describe("computeDashboardStats", () => {
  const stats = computeDashboardStats(jobs, history, interviews, new Date("2026-12-01T00:00:00Z"));

  it("matches the dashboard definitions", () => {
    expect(stats.totalJobs).toBe(7);
    expect(stats.applied).toBe(6);
    expect(stats.waiting).toBe(2);
    expect(stats.companiesContacted).toBe(2); // interview + offer companies (rejection is not contact)
    expect(stats.interviewsScheduled).toBe(1);
    expect(stats.offers).toBe(1);
    expect(stats.rejected).toBe(1);
    expect(stats.statusDistribution.reduce((a, s) => a + s.count, 0)).toBe(7);
  });
});

describe("applicationsOverTime", () => {
  it("buckets applications into weeks", () => {
    const series = applicationsOverTime(jobs, new Date("2026-11-10T12:00:00Z"), 8);
    expect(series).toHaveLength(8);
    expect(series.reduce((a, b) => a + b.count, 0)).toBe(6);
    expect(series.at(-1)!.week).toBe("2026-11-08");
  });
});

describe("rangeFromPreset", () => {
  it("returns open range for 'all'", () => {
    expect(rangeFromPreset("all", new Date())).toEqual({ from: null, to: null });
  });
  it("returns 30-day range", () => {
    expect(rangeFromPreset("30d", new Date("2026-12-31T12:00:00Z"))).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });
});
