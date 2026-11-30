"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, validationFail, type ActionResult } from "@/lib/actions";
import { check, handleActionError } from "@/lib/action-utils";
import { customReminderSchema, taskSchema } from "@/lib/validation/entities";
import { formToObject } from "@/lib/validation/common";
import { localInputToIso, readTzOffset } from "@/lib/datetime";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { daysSince } from "@/lib/domain/followups";
import { getAiProvider, AiOutputError } from "@/lib/ai";
import { resolveAiChoice } from "@/lib/ai/choice";
import { readUseAi } from "@/lib/domain/ai-choice";
import { followUpMessageSchema, type FollowUpMessage } from "@/lib/ai/schemas";
import { FOLLOW_UP_SYSTEM, followUpPrompt, type FollowUpContext } from "@/lib/ai/prompts";
import { templateFollowUp } from "@/lib/messages/template";

const idSchema = z.uuid();

function revalidateAll(jobId?: string | null) {
  revalidatePath("/followups");
  revalidatePath("/");
  revalidatePath("/notifications");
  if (jobId) revalidatePath(`/jobs/${jobId}`);
}

export async function saveTaskAction(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = taskSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const tz = readTzOffset(formData);
    const row = { ...parsed.data, due_at: parsed.data.due_at ? localInputToIso(parsed.data.due_at, tz) : null };
    const supabase = await createClient();
    const id = formData.get("id");
    let taskId: string;
    if (typeof id === "string" && id) {
      if (!idSchema.safeParse(id).success) return fail("not_found");
      const res = await supabase.from("tasks").update(row).eq("id", id).select("id").single();
      taskId = check(res).id;
    } else {
      const res = await supabase.from("tasks").insert({ ...row, user_id: user.id }).select("id").single();
      taskId = check(res).id;
    }
    revalidateAll(row.job_id);
    return ok({ id: taskId });
  } catch (err) {
    return handleActionError("tasks.save", err);
  }
}

export async function toggleTaskAction(id: string, done: boolean): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(
      await supabase.from("tasks").update({ completed_at: done ? new Date().toISOString() : null }).eq("id", id).select("job_id"),
    );
    if (rows.length === 0) return fail("not_found");
    revalidateAll(rows[0]?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("tasks.toggle", err);
  }
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(await supabase.from("tasks").delete().eq("id", id).select("job_id"));
    if (rows.length === 0) return fail("not_found");
    revalidateAll(rows[0]?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("tasks.delete", err);
  }
}

export async function saveCustomReminderAction(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = customReminderSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const supabase = await createClient();
    const res = await supabase
      .from("reminders")
      .insert({
        user_id: user.id,
        type: "custom",
        title: parsed.data.title,
        message: parsed.data.message,
        job_id: parsed.data.job_id,
        due_at: localInputToIso(parsed.data.due_at, readTzOffset(formData)),
      })
      .select("id")
      .single();
    const row = check(res);
    revalidateAll(parsed.data.job_id);
    return ok({ id: row.id });
  } catch (err) {
    return handleActionError("reminders.save", err);
  }
}

export async function setReminderStatusAction(id: string, status: "done" | "dismissed" | "pending"): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(id).success || !["done", "dismissed", "pending"].includes(status)) return fail("not_found");
    const supabase = await createClient();
    const rows = check(
      await supabase
        .from("reminders")
        .update({ status, completed_at: status === "pending" ? null : new Date().toISOString() })
        .eq("id", id)
        .select("job_id"),
    );
    if (rows.length === 0) return fail("not_found");
    revalidateAll(rows[0]?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("reminders.status", err);
  }
}

export async function deleteReminderAction(id: string): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(await supabase.from("reminders").delete().eq("id", id).select("job_id"));
    if (rows.length === 0) return fail("not_found");
    revalidateAll(rows[0]?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("reminders.delete", err);
  }
}

const messageInput = z.object({
  job_id: z.uuid(),
  contact_id: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
  language: z.enum(["he", "en"]),
  tone: z.enum(["formal", "friendly"]),
  channel: z.enum(["email", "linkedin", "whatsapp"]),
});

/**
 * Draft a follow-up message. Returns text only — nothing is sent, ever.
 * The user edits, copies and sends it themselves.
 */
export async function generateFollowUpAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<FollowUpMessage & { source: "ai" | "template"; email: string | null }>> {
  try {
    const user = await requireUser();
    const parsed = messageInput.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const { job_id, contact_id, language, tone, channel } = parsed.data;
    const supabase = await createClient();

    const job = check(
      await supabase
        .from("jobs")
        .select("title, applied_at, notes, company:companies(name), history:status_history(to_status, note, changed_at)")
        .eq("id", job_id)
        .single(),
    );
    const contact = contact_id
      ? check(await supabase.from("contacts").select("full_name, position, email").eq("id", contact_id).single())
      : null;
    const profile = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();

    const ctx: FollowUpContext = {
      language,
      tone,
      channel,
      jobTitle: job.title,
      company: job.company?.name ?? "",
      appliedAt: job.applied_at,
      daysSince: daysSince(job.applied_at),
      recipientName: contact?.full_name ?? null,
      recipientPosition: contact?.position ?? null,
      previousCommunication: job.history
        .filter((h) => h.note)
        .slice(-5)
        .map((h) => `${h.changed_at.slice(0, 10)} [${h.to_status}]: ${h.note}`),
      userName: profile.data?.full_name ?? null,
    };

    // AI only when the user ticked "use AI" for this draft (and a key is configured).
    const ai = await resolveAiChoice(supabase, user.id, readUseAi(formData));
    if (!ai) {
      return ok({ ...templateFollowUp(ctx), source: "template", email: contact?.email ?? null });
    }
    if (!rateLimit(`ai:${user.id}`, LIMITS.ai.limit, LIMITS.ai.windowMs).allowed) return fail("rate_limited");
    try {
      const msg = await getAiProvider(ai.model).generateJson({
        system: FOLLOW_UP_SYSTEM,
        prompt: followUpPrompt(ctx),
        schema: followUpMessageSchema,
        maxTokens: 2000,
        effort: "low",
      });
      return ok({ ...msg, source: "ai", email: contact?.email ?? null });
    } catch (err) {
      if (err instanceof AiOutputError) {
        return ok({ ...templateFollowUp(ctx), source: "template", email: contact?.email ?? null });
      }
      throw err;
    }
  } catch (err) {
    return handleActionError("followups.generate", err);
  }
}
