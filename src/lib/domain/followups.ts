export const DEFAULT_FOLLOWUP_INTERVALS = [3, 5, 7] as const;

/** Reminders fire at 09:00 Israel time (06:00/07:00 UTC); we use 07:00 UTC = 09:00 IST / 10:00 IDT. */
const REMINDER_HOUR_UTC = 7;

export interface PlannedFollowUp {
  offset_days: number;
  due_at: string; // ISO
}

function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days, REMINDER_HOUR_UTC, 0, 0));
  return date.toISOString();
}

/**
 * Plan follow-up reminders N days after the application date.
 * Intervals are de-duplicated and sorted; reminders already in the past
 * (relative to `now`) are skipped unless it's the latest one — so a job
 * entered late still gets one actionable reminder instead of a burst.
 */
export function planFollowUps(
  appliedAt: string | null,
  intervals: readonly number[],
  now: Date = new Date(),
): PlannedFollowUp[] {
  if (!appliedAt || !/^\d{4}-\d{2}-\d{2}$/.test(appliedAt)) return [];
  const unique = [...new Set(intervals.filter((n) => Number.isInteger(n) && n >= 1 && n <= 90))].sort(
    (a, b) => a - b,
  );
  const planned = unique.map((offset) => ({ offset_days: offset, due_at: addDays(appliedAt, offset) }));
  const future = planned.filter((p) => new Date(p.due_at).getTime() > now.getTime());
  if (future.length === planned.length) return planned;
  const lastPast = planned.filter((p) => new Date(p.due_at).getTime() <= now.getTime()).at(-1);
  return lastPast ? [lastPast, ...future] : future;
}

export interface ReminderLike {
  status: "pending" | "done" | "dismissed" | "cancelled";
  due_at: string;
}

export type ReminderBucket = "overdue" | "today" | "upcoming" | "completed";

export function reminderBucket(r: ReminderLike, now: Date, timeZone = "Asia/Jerusalem"): ReminderBucket {
  if (r.status !== "pending") return "completed";
  const due = new Date(r.due_at);
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const dueDay = fmt.format(due);
  const today = fmt.format(now);
  if (dueDay === today) return due.getTime() < now.getTime() ? "overdue" : "today";
  return due.getTime() < now.getTime() ? "overdue" : "upcoming";
}

/** Days elapsed since a plain date (YYYY-MM-DD), floored, never negative. */
export function daysSince(isoDate: string | null, now: Date = new Date()): number | null {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const start = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((today - start) / 86_400_000));
}
