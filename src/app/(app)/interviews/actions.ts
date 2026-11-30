"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, validationFail, type ActionResult } from "@/lib/actions";
import { check, handleActionError } from "@/lib/action-utils";
import { interviewQuestionSchema, interviewSchema } from "@/lib/validation/entities";
import { formToObject } from "@/lib/validation/common";
import { EXT_BY_KIND, validateUpload } from "@/lib/files/validate";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { localInputToIso, readTzOffset } from "@/lib/datetime";

const idSchema = z.uuid();

function revalidateInterviews(jobId?: string | null) {
  revalidatePath("/interviews");
  revalidatePath("/");
  if (jobId) revalidatePath(`/jobs/${jobId}`);
}

export async function saveInterviewAction(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = interviewSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const { remind: _remind, ...data } = parsed.data;
    void _remind;
    const row = { ...data, scheduled_at: localInputToIso(data.scheduled_at, readTzOffset(formData)) };
    const supabase = await createClient();
    const id = formData.get("id");

    let interviewId: string;
    if (typeof id === "string" && id) {
      if (!idSchema.safeParse(id).success) return fail("not_found");
      const res = await supabase.from("interviews").update(row).eq("id", id).select("id").single();
      interviewId = check(res).id;
    } else {
      const res = await supabase.from("interviews").insert({ ...row, user_id: user.id }).select("id").single();
      interviewId = check(res).id;
    }
    revalidateInterviews(data.job_id);
    return ok({ id: interviewId });
  } catch (err) {
    return handleActionError("interviews.save", err);
  }
}

export async function deleteInterviewAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const docs = await supabase.from("interview_documents").select("storage_path").eq("interview_id", id);
    const rows = check(await supabase.from("interviews").delete().eq("id", id).select("id, job_id"));
    if (rows.length === 0) return fail("not_found");
    const paths = (docs.data ?? []).map((d) => d.storage_path);
    if (paths.length) await supabase.storage.from("interview-docs").remove(paths);
    await audit(supabase, user.id, "interview.deleted", { type: "interview", id });
    revalidateInterviews(rows[0]?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("interviews.delete", err);
  }
}

export async function saveQuestionAction(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = interviewQuestionSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const supabase = await createClient();
    const id = formData.get("id");
    let qid: string;
    if (typeof id === "string" && id) {
      if (!idSchema.safeParse(id).success) return fail("not_found");
      const res = await supabase
        .from("interview_questions")
        .update({ question: parsed.data.question, answer: parsed.data.answer })
        .eq("id", id)
        .select("id")
        .single();
      qid = check(res).id;
    } else {
      const { count } = await supabase
        .from("interview_questions")
        .select("id", { count: "exact", head: true })
        .eq("interview_id", parsed.data.interview_id);
      const res = await supabase
        .from("interview_questions")
        .insert({ ...parsed.data, position: count ?? 0, user_id: user.id })
        .select("id")
        .single();
      qid = check(res).id;
    }
    const jobRow = await supabase.from("interviews").select("job_id").eq("id", parsed.data.interview_id).single();
    revalidateInterviews(jobRow.data?.job_id);
    return ok({ id: qid });
  } catch (err) {
    return handleActionError("interviews.question", err);
  }
}

export async function deleteQuestionAction(id: string): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(await supabase.from("interview_questions").delete().eq("id", id).select("interview:interviews(job_id)"));
    if (rows.length === 0) return fail("not_found");
    revalidateInterviews(rows[0]?.interview?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("interviews.question_delete", err);
  }
}

export async function uploadInterviewDocAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!rateLimit(`upload:${user.id}`, LIMITS.upload.limit, LIMITS.upload.windowMs).allowed) return fail("rate_limited");
    const interviewId = formData.get("interview_id");
    if (typeof interviewId !== "string" || !idSchema.safeParse(interviewId).success) return fail("not_found");
    const file = formData.get("file");
    const v = await validateUpload(file instanceof File ? file : null, ["pdf", "docx", "png", "jpeg", "txt"]);
    if (!v.ok) return fail("validation", { file: [v.error] });

    const supabase = await createClient();
    const interview = check(await supabase.from("interviews").select("id, job_id").eq("id", interviewId).single());
    const path = `${user.id}/${interview.id}/${randomUUID()}.${EXT_BY_KIND[v.kind]}`;
    const up = await supabase.storage.from("interview-docs").upload(path, v.bytes, { contentType: v.mime, upsert: false });
    if (up.error) throw { code: "storage_upload", message: up.error.message };
    const ins = await supabase.from("interview_documents").insert({
      user_id: user.id,
      interview_id: interview.id,
      storage_path: path,
      file_name: v.safeName,
      mime_type: v.mime,
      size_bytes: v.bytes.byteLength,
    });
    if (ins.error) {
      await supabase.storage.from("interview-docs").remove([path]);
      throw ins.error;
    }
    await audit(supabase, user.id, "interview_doc.uploaded", { type: "interview", id: interview.id });
    revalidateInterviews(interview.job_id);
    return ok();
  } catch (err) {
    return handleActionError("interviews.upload_doc", err);
  }
}

export async function deleteInterviewDocAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(
      await supabase.from("interview_documents").delete().eq("id", id).select("storage_path, interview:interviews(job_id)"),
    );
    if (rows.length === 0) return fail("not_found");
    await supabase.storage.from("interview-docs").remove([rows[0]!.storage_path]);
    await audit(supabase, user.id, "interview_doc.deleted", { type: "interview_document", id });
    revalidateInterviews(rows[0]?.interview?.job_id);
    return ok();
  } catch (err) {
    return handleActionError("interviews.delete_doc", err);
  }
}
