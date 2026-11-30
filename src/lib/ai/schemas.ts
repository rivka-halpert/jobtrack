import { z } from "zod";

/**
 * Model output schemas. Every field is nullable: the model must return null
 * for anything it cannot find rather than invent it.
 */
export const extractedJobSchema = z.object({
  title: z.string().nullable(),
  company: z.string().nullable(),
  location: z.string().nullable(),
  work_arrangement: z.enum(["onsite", "hybrid", "remote"]).nullable(),
  description: z.string().nullable(),
  requirements: z.string().nullable(),
  salary_min: z.number().nullable(),
  salary_max: z.number().nullable(),
  salary_currency: z.string().nullable(),
  category: z.string().nullable(),
  published_at: z.string().nullable(),
});
export type ExtractedJob = z.infer<typeof extractedJobSchema>;

export const followUpMessageSchema = z.object({
  subject: z.string(),
  body: z.string(),
});
export type FollowUpMessage = z.infer<typeof followUpMessageSchema>;
