import { z } from "zod";
import { JOB_STATUSES } from "@/lib/domain/status";
import {
  checkbox,
  dateTimeLocal,
  emptyToNull,
  optionalDate,
  optionalDateTime,
  optionalEmail,
  optionalNumber,
  optionalText,
  optionalUrl,
  optionalUuid,
  optionalWebsite,
  requiredText,
} from "./common";

export const JOB_SOURCES = [
  "linkedin",
  "company_website",
  "job_board",
  "referral",
  "recruiter",
  "facebook",
  "alljobs",
  "drushim",
  "indeed",
  "glassdoor",
  "other",
] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

export const WORK_ARRANGEMENTS = ["onsite", "hybrid", "remote"] as const;
export const SALARY_PERIODS = ["hour", "month", "year"] as const;
export const INTERVIEW_TYPES = ["phone", "video", "onsite", "technical", "hr", "home_assignment", "panel", "other"] as const;
export const CV_LANGUAGES = ["he", "en"] as const;

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(emptyToNull, z.enum(values).nullable().optional()).transform((v) => v ?? null);

// --------------------------------------------------------------------------
export const companySchema = z.object({
  name: requiredText(200),
  website: optionalWebsite,
  industry: optionalText(120),
  address: optionalText(300),
  phone: optionalText(50),
  email: optionalEmail,
  notes: optionalText(10000),
});
export type CompanyInput = z.infer<typeof companySchema>;

// --------------------------------------------------------------------------
export const contactSchema = z.object({
  full_name: requiredText(200),
  position: optionalText(200),
  company_id: optionalUuid,
  email: optionalEmail,
  phone: optionalText(50),
  linkedin_url: optionalUrl,
  notes: optionalText(10000),
});
export type ContactInput = z.infer<typeof contactSchema>;

// --------------------------------------------------------------------------
export const jobSchema = z
  .object({
    title: requiredText(200),
    /** Existing company id, or empty when `new_company_name` is given. */
    company_id: optionalUuid,
    new_company_name: optionalText(200),
    description: optionalText(50000),
    requirements: optionalText(20000),
    location: optionalText(200),
    work_arrangement: optionalEnum(WORK_ARRANGEMENTS),
    salary_min: optionalNumber(0, 1e9),
    salary_max: optionalNumber(0, 1e9),
    salary_currency: z
      .preprocess((v) => (typeof v === "string" && v.trim() ? v.trim().toUpperCase() : "ILS"), z.string().regex(/^[A-Z]{3}$/, "invalidNumber")),
    salary_period: z.preprocess((v) => v || "month", z.enum(SALARY_PERIODS)),
    source: z.preprocess((v) => v || "other", z.enum(JOB_SOURCES)),
    source_detail: optionalText(200),
    url: optionalUrl,
    category: optionalText(120),
    published_at: optionalDate,
    applied_at: optionalDate,
    status: z.preprocess((v) => v || "saved", z.enum(JOB_STATUSES)),
    notes: optionalText(20000),
    contact_ids: z.array(z.uuid()).max(50).default([]),
    cv_version_id: optionalUuid,
    /** User explicitly confirmed saving despite a duplicate warning. */
    ignore_duplicates: checkbox.default(false),
  })
  .refine((d) => d.company_id || d.new_company_name, { message: "required", path: ["company_id"] })
  .refine((d) => d.salary_min === null || d.salary_max === null || d.salary_min <= d.salary_max, {
    message: "salaryRange",
    path: ["salary_max"],
  });
export type JobInput = z.infer<typeof jobSchema>;

export const statusChangeSchema = z.object({
  job_id: z.uuid(),
  status: z.enum(JOB_STATUSES),
  note: optionalText(2000),
});

// --------------------------------------------------------------------------
export const cvMetaSchema = z.object({
  name: requiredText(120),
  language: z.enum(CV_LANGUAGES),
  category: optionalText(120),
  tags: z
    .preprocess(
      (v) =>
        typeof v === "string"
          ? v
              .split(/[,،]/)
              .map((s) => s.trim())
              .filter(Boolean)
          : v ?? [],
      z.array(z.string().max(40, "tooLong:40")).max(20),
    ),
  description: optionalText(2000),
  is_default: checkbox.default(false),
});
export type CvMetaInput = z.infer<typeof cvMetaSchema>;

// --------------------------------------------------------------------------
export const interviewSchema = z.object({
  job_id: z.uuid("required"),
  interview_type: z.enum(INTERVIEW_TYPES),
  stage: optionalText(120),
  scheduled_at: dateTimeLocal,
  duration_minutes: optionalNumber(5, 600),
  interviewer_name: optionalText(200),
  interviewer_position: optionalText(200),
  location: optionalText(300),
  meeting_url: optionalUrl,
  preparation_notes: optionalText(20000),
  feedback: optionalText(20000),
  improvement_points: optionalText(20000),
  next_steps: optionalText(5000),
  remind: checkbox.default(false),
});
export type InterviewInput = z.infer<typeof interviewSchema>;

export const interviewQuestionSchema = z.object({
  interview_id: z.uuid(),
  question: requiredText(2000),
  answer: optionalText(10000),
});

// --------------------------------------------------------------------------
export const taskSchema = z.object({
  title: requiredText(300),
  description: optionalText(5000),
  due_at: optionalDateTime,
  job_id: optionalUuid,
});

export const customReminderSchema = z.object({
  title: requiredText(300),
  message: optionalText(5000),
  due_at: dateTimeLocal,
  job_id: optionalUuid,
});

// --------------------------------------------------------------------------
export const intervalsSchema = z.preprocess(
  (v) =>
    typeof v === "string"
      ? v
          .split(/[,\s،]+/)
          .filter(Boolean)
          .map((s) => Number(s))
      : v,
  z
    .array(z.number().int("intervals").min(1, "intervals").max(90, "intervals"))
    .min(1, "intervals")
    .max(10, "intervals")
    .transform((arr) => [...new Set(arr)].sort((a, b) => a - b)),
);

export const settingsSchema = z.object({
  full_name: optionalText(200),
  timezone: z.string().trim().min(1).max(64).default("Asia/Jerusalem"),
  followup_intervals: intervalsSchema,
  followup_auto_create: checkbox,
  email_notifications: checkbox,
  notify_followups: checkbox,
  notify_interviews: checkbox,
  notify_overdue_tasks: checkbox,
  notify_custom: checkbox,
  interview_reminder_hours: z.coerce.number().int().min(1, "invalidNumber").max(168, "invalidNumber"),
  ai_enabled: checkbox,
  ai_model_tier: z.enum(["quality", "economy"]),
});
