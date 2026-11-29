import {
  ACTIVE_STATUSES,
  INTERVIEW_STATUSES,
  NO_RESPONSE_STATUSES,
  RESPONSE_STATUSES,
  statusGroup,
  type JobStatus,
} from "./status";

/**
 * All analytics are pure functions over the user's real records.
 *
 * Definitions (also shown in the UI, see dictionary.analytics.definitionsBody):
 * - Application: a job with an application date (`applied_at`).
 * - Response: the job reached any of RESPONSE_STATUSES (contact, interview stages,
 *   assignment, decision, offer, rejection). "application_received" is an automatic
 *   acknowledgement and does NOT count as a response.
 * - Rates are relative to applications whose `applied_at` is inside the range.
 */

export interface AJob {
  id: string;
  status: JobStatus;
  applied_at: string | null; // YYYY-MM-DD
  created_at: string;
  source: string;
  category: string | null;
  company_id: string;
}

export interface AHistory {
  job_id: string;
  to_status: JobStatus;
  changed_at: string;
}

export interface AInterview {
  job_id: string;
  scheduled_at: string;
}

export interface DateRange {
  from: string | null; // YYYY-MM-DD inclusive
  to: string | null; // YYYY-MM-DD inclusive
}

interface JobFacts {
  job: AJob;
  responded: boolean;
  firstResponseAt: number | null;
  interviewed: boolean;
  firstInterviewAt: number | null;
  offered: boolean;
}

const DAY = 86_400_000;

function dateMs(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

function min(a: number | null, b: number | null) {
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

export function buildFacts(jobs: AJob[], history: AHistory[], interviews: AInterview[]): Map<string, JobFacts> {
  const facts = new Map<string, JobFacts>();
  for (const job of jobs) {
    facts.set(job.id, {
      job,
      responded: RESPONSE_STATUSES.includes(job.status),
      firstResponseAt: null,
      interviewed: INTERVIEW_STATUSES.includes(job.status),
      firstInterviewAt: null,
      offered: job.status === "offer",
    });
  }
  for (const h of history) {
    const f = facts.get(h.job_id);
    if (!f) continue;
    const at = new Date(h.changed_at).getTime();
    if (RESPONSE_STATUSES.includes(h.to_status)) {
      f.responded = true;
      f.firstResponseAt = min(f.firstResponseAt, at);
    }
    if (INTERVIEW_STATUSES.includes(h.to_status)) {
      f.interviewed = true;
      f.firstInterviewAt = min(f.firstInterviewAt, at);
    }
    if (h.to_status === "offer") f.offered = true;
  }
  for (const i of interviews) {
    const f = facts.get(i.job_id);
    if (!f) continue;
    f.interviewed = true;
    f.responded = true;
    const at = new Date(i.scheduled_at).getTime();
    f.firstInterviewAt = min(f.firstInterviewAt, at);
    f.firstResponseAt = min(f.firstResponseAt, at);
  }
  return facts;
}

export function inRange(appliedAt: string | null, range: DateRange): boolean {
  if (!appliedAt) return false;
  if (range.from && appliedAt < range.from) return false;
  if (range.to && appliedAt > range.to) return false;
  return true;
}

function ratio(part: number, whole: number): number | null {
  return whole === 0 ? null : part / whole;
}

function avg(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

export interface GroupRow {
  key: string;
  applications: number;
  responses: number;
  interviews: number;
  offers: number;
  responseRate: number | null;
}

export interface AnalyticsResult {
  totalApplications: number;
  responseRate: number | null;
  interviewRate: number | null;
  offerRate: number | null;
  rejectionRate: number | null;
  avgResponseDays: number | null;
  avgFirstInterviewDays: number | null;
  breakdown: { noResponse: number; active: number; offer: number; rejected: number; closed: number };
  bySource: GroupRow[];
  byCategory: GroupRow[];
  monthly: { month: string; applied: number; responses: number; interviews: number; offers: number }[];
}

function groupBy(facts: JobFacts[], keyOf: (j: AJob) => string): GroupRow[] {
  const rows = new Map<string, GroupRow>();
  for (const f of facts) {
    const key = keyOf(f.job);
    const row = rows.get(key) ?? { key, applications: 0, responses: 0, interviews: 0, offers: 0, responseRate: null };
    row.applications += 1;
    if (f.responded) row.responses += 1;
    if (f.interviewed) row.interviews += 1;
    if (f.offered) row.offers += 1;
    rows.set(key, row);
  }
  return [...rows.values()]
    .map((r) => ({ ...r, responseRate: ratio(r.responses, r.applications) }))
    .sort((a, b) => b.applications - a.applications || a.key.localeCompare(b.key));
}

export function computeAnalytics(
  jobs: AJob[],
  history: AHistory[],
  interviews: AInterview[],
  range: DateRange,
): AnalyticsResult {
  const all = buildFacts(jobs, history, interviews);
  const apps = [...all.values()].filter((f) => inRange(f.job.applied_at, range));
  const n = apps.length;

  const responded = apps.filter((f) => f.responded);
  const interviewed = apps.filter((f) => f.interviewed);
  const offered = apps.filter((f) => f.offered);
  const rejectedNow = apps.filter((f) => f.job.status === "rejected");

  const responseDays = responded.flatMap((f) => {
    if (f.firstResponseAt === null || !f.job.applied_at) return [];
    const d = (f.firstResponseAt - dateMs(f.job.applied_at)) / DAY;
    return d >= 0 ? [d] : [];
  });
  const interviewDays = interviewed.flatMap((f) => {
    if (f.firstInterviewAt === null || !f.job.applied_at) return [];
    const d = (f.firstInterviewAt - dateMs(f.job.applied_at)) / DAY;
    return d >= 0 ? [d] : [];
  });

  const breakdown = { noResponse: 0, active: 0, offer: 0, rejected: 0, closed: 0 };
  for (const f of apps) {
    const g = statusGroup(f.job.status);
    if (g === "saved") continue; // cannot happen for applications, defensive
    breakdown[g] += 1;
  }

  const monthlyMap = new Map<string, { month: string; applied: number; responses: number; interviews: number; offers: number }>();
  for (const f of apps) {
    const month = f.job.applied_at!.slice(0, 7);
    const m = monthlyMap.get(month) ?? { month, applied: 0, responses: 0, interviews: 0, offers: 0 };
    m.applied += 1;
    if (f.responded) m.responses += 1;
    if (f.interviewed) m.interviews += 1;
    if (f.offered) m.offers += 1;
    monthlyMap.set(month, m);
  }

  return {
    totalApplications: n,
    responseRate: ratio(responded.length, n),
    interviewRate: ratio(interviewed.length, n),
    offerRate: ratio(offered.length, n),
    rejectionRate: ratio(rejectedNow.length, n),
    avgResponseDays: avg(responseDays),
    avgFirstInterviewDays: avg(interviewDays),
    breakdown,
    bySource: groupBy(apps, (j) => j.source),
    byCategory: groupBy(apps, (j) => j.category?.trim() || ""),
    monthly: [...monthlyMap.values()].sort((a, b) => a.month.localeCompare(b.month)),
  };
}

export interface DashboardStats {
  totalJobs: number;
  applied: number;
  waiting: number;
  companiesContacted: number;
  interviewsScheduled: number;
  offers: number;
  rejected: number;
  statusDistribution: { status: JobStatus; count: number }[];
  responseRate: number | null;
  interviewConversion: number | null;
  successRate: number | null;
}

export function computeDashboardStats(
  jobs: AJob[],
  history: AHistory[],
  interviews: AInterview[],
  now: Date,
): DashboardStats {
  const facts = buildFacts(jobs, history, interviews);
  const applications = [...facts.values()].filter((f) => f.job.applied_at);
  const contactedCompanies = new Set<string>();
  for (const f of facts.values()) {
    const reachedHumanContact =
      ACTIVE_STATUSES.includes(f.job.status) ||
      f.offered ||
      f.interviewed ||
      history.some((h) => h.job_id === f.job.id && ACTIVE_STATUSES.includes(h.to_status));
    if (reachedHumanContact) contactedCompanies.add(f.job.company_id);
  }
  const distribution = new Map<JobStatus, number>();
  for (const j of jobs) distribution.set(j.status, (distribution.get(j.status) ?? 0) + 1);

  const responded = applications.filter((f) => f.responded).length;
  const interviewed = applications.filter((f) => f.interviewed).length;
  const offered = applications.filter((f) => f.offered).length;

  return {
    totalJobs: jobs.length,
    applied: applications.length,
    waiting: jobs.filter((j) => NO_RESPONSE_STATUSES.includes(j.status)).length,
    companiesContacted: contactedCompanies.size,
    interviewsScheduled: interviews.filter((i) => new Date(i.scheduled_at).getTime() >= now.getTime()).length,
    offers: [...facts.values()].filter((f) => f.offered).length,
    rejected: jobs.filter((j) => j.status === "rejected").length,
    statusDistribution: [...distribution.entries()]
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count),
    responseRate: ratio(responded, applications.length),
    interviewConversion: ratio(interviewed, applications.length),
    successRate: ratio(offered, applications.length),
  };
}

/** Weekly application counts for the last `weeks` weeks (weeks start on Sunday, UTC). */
export function applicationsOverTime(jobs: AJob[], now: Date, weeks = 12): { week: string; count: number }[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const startOfThisWeek = today - new Date(today).getUTCDay() * DAY;
  const buckets: { week: string; start: number; count: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = startOfThisWeek - i * 7 * DAY;
    buckets.push({ week: new Date(start).toISOString().slice(0, 10), start, count: 0 });
  }
  for (const j of jobs) {
    if (!j.applied_at) continue;
    const t = dateMs(j.applied_at);
    const b = buckets.find((bk) => t >= bk.start && t < bk.start + 7 * DAY);
    if (b) b.count += 1;
  }
  return buckets.map(({ week, count }) => ({ week, count }));
}

export function rangeFromPreset(preset: string | undefined, now: Date): DateRange {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const daysAgo = (n: number) => iso(new Date(now.getTime() - n * DAY));
  switch (preset) {
    case "30d":
      return { from: daysAgo(30), to: iso(now) };
    case "90d":
      return { from: daysAgo(90), to: iso(now) };
    case "1y":
      return { from: daysAgo(365), to: iso(now) };
    default:
      return { from: null, to: null };
  }
}
