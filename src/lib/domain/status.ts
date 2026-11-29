/**
 * Single source of truth for job statuses and their semantics.
 * Mirrors the Postgres enum `public.job_status`.
 */
export const JOB_STATUSES = [
  "saved",
  "applied",
  "waiting_response",
  "application_received",
  "initial_contact",
  "phone_interview",
  "technical_interview",
  "additional_interview",
  "home_assignment",
  "final_interview",
  "waiting_decision",
  "offer",
  "rejected",
  "withdrawn",
  "closed",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export function isJobStatus(v: unknown): v is JobStatus {
  return typeof v === "string" && (JOB_STATUSES as readonly string[]).includes(v);
}

/** Submitted, no human response yet. `application_received` is an automatic ack, not a response. */
export const NO_RESPONSE_STATUSES: readonly JobStatus[] = [
  "applied",
  "waiting_response",
  "application_received",
];

export const INTERVIEW_STATUSES: readonly JobStatus[] = [
  "phone_interview",
  "technical_interview",
  "additional_interview",
  "home_assignment",
  "final_interview",
];

/** In an active process with the employer (after a response, before a decision). */
export const ACTIVE_STATUSES: readonly JobStatus[] = [
  "initial_contact",
  ...INTERVIEW_STATUSES,
  "waiting_decision",
];

/** Any of these means the employer responded. */
export const RESPONSE_STATUSES: readonly JobStatus[] = [
  ...ACTIVE_STATUSES,
  "offer",
  "rejected",
];

export const CLOSED_STATUSES: readonly JobStatus[] = ["withdrawn", "closed"];

export type StatusGroup = "saved" | "noResponse" | "active" | "offer" | "rejected" | "closed";

export function statusGroup(status: JobStatus): StatusGroup {
  if (status === "saved") return "saved";
  if (NO_RESPONSE_STATUSES.includes(status)) return "noResponse";
  if (ACTIVE_STATUSES.includes(status)) return "active";
  if (status === "offer") return "offer";
  if (status === "rejected") return "rejected";
  return "closed";
}

export function isResponseStatus(s: JobStatus) {
  return RESPONSE_STATUSES.includes(s);
}

export function isInterviewStatus(s: JobStatus) {
  return INTERVIEW_STATUSES.includes(s);
}

/** Statuses at which pending follow-up reminders no longer make sense. */
export function stopsFollowUps(s: JobStatus) {
  return s === "saved" || isResponseStatus(s) || CLOSED_STATUSES.includes(s);
}

/** Statuses at which follow-ups should be planned. */
export function startsFollowUps(s: JobStatus) {
  return NO_RESPONSE_STATUSES.includes(s);
}

/** Tailwind classes per group (tokens only; text label always accompanies colour). */
export const STATUS_GROUP_STYLE: Record<StatusGroup, string> = {
  saved: "bg-muted text-muted-foreground ring-border",
  noResponse: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900",
  active: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/40 dark:text-sky-200 dark:ring-sky-900",
  offer: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900",
  rejected: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-200 dark:ring-rose-900",
  closed: "bg-zinc-100 text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800",
};

/** Kanban columns: grouped so the board stays usable on one screen. */
export const KANBAN_COLUMNS: { id: string; statuses: JobStatus[] }[] = [
  { id: "saved", statuses: ["saved"] },
  { id: "noResponse", statuses: ["applied", "waiting_response", "application_received"] },
  { id: "contact", statuses: ["initial_contact"] },
  {
    id: "interviews",
    statuses: ["phone_interview", "technical_interview", "additional_interview", "home_assignment", "final_interview"],
  },
  { id: "decision", statuses: ["waiting_decision", "offer"] },
  { id: "closed", statuses: ["rejected", "withdrawn", "closed"] },
];
