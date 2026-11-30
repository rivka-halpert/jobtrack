"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, validationFail, type ActionResult } from "@/lib/actions";
import { check, handleActionError } from "@/lib/action-utils";
import { jobSchema, statusChangeSchema } from "@/lib/validation/entities";
import { formToObject } from "@/lib/validation/common";
import { findDuplicates, normalizeJobUrl, type DuplicateMatch } from "@/lib/domain/duplicates";
import { listDuplicateCandidates } from "@/lib/data/jobs";
import { syncFollowUps } from "@/lib/data/followups";
import { createCvSnapshot } from "@/lib/cv/snapshot";
import { audit } from "@/lib/audit";

const idSchema = z.uuid();

function revalidateJobs(id?: string) {
  revalidatePath("/jobs");
  revalidatePath("/");
  revalidatePath("/followups");
  if (id) revalidatePath(`/jobs/${id}`);
}

export async function saveJobAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = jobSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const input = parsed.data;
    const rawId = formData.get("id");
    const editingId = typeof rawId === "string" && rawId ? rawId : null;
    if (editingId && !idSchema.safeParse(editingId).success) return fail("not_found");

    const supabase = await createClient();

    // Duplicate detection (skippable after explicit confirmation).
    if (!input.ignore_duplicates) {
      const candidates = await listDuplicateCandidates();
      const matches: DuplicateMatch[] = findDuplicates(
        { title: input.title, company_id: input.company_id, company_name: input.new_company_name, url: input.url },
        candidates,
        editingId ?? undefined,
      );
      if (matches.length > 0) {
        return fail("duplicate", undefined, matches.slice(0, 5).map((m) => ({ id: m.id, title: m.title, company: m.company_name, reason: m.reason, status: m.status })));
      }
    }

    // Resolve company: existing id, or find-or-create by name.
    let companyId = input.company_id;
    let companyName = "";
    if (!companyId && input.new_company_name) {
      const { data: existing } = await supabase
        .from("companies")
        .select("id, name")
        .ilike("name", input.new_company_name.replace(/[%_\\]/g, (m) => `\\${m}`))
        .maybeSingle();
      if (existing) {
        companyId = existing.id;
        companyName = existing.name;
      } else {
        const created = check(
          await supabase.from("companies").insert({ name: input.new_company_name, user_id: user.id }).select("id, name").single(),
        );
        companyId = created.id;
        companyName = created.name;
      }
    } else if (companyId) {
      const c = check(await supabase.from("companies").select("name").eq("id", companyId).single());
      companyName = c.name;
    }

    const row = {
      title: input.title,
      company_id: companyId!,
      description: input.description,
      requirements: input.requirements,
      location: input.location,
      work_arrangement: input.work_arrangement,
      salary_min: input.salary_min,
      salary_max: input.salary_max,
      salary_currency: input.salary_currency,
      salary_period: input.salary_period,
      source: input.source,
      source_detail: input.source_detail,
      url: input.url,
      url_normalized: normalizeJobUrl(input.url),
      category: input.category,
      published_at: input.published_at,
      applied_at: input.applied_at,
      notes: input.notes,
    };

    let jobId: string;
    let previousStatus: string | null = null;
    if (editingId) {
      const before = check(await supabase.from("jobs").select("status").eq("id", editingId).single());
      previousStatus = before.status;
      const res = await supabase.from("jobs").update(row).eq("id", editingId).select("id").single();
      jobId = check(res).id;
      if (before.status !== input.status) {
        const r = await supabase.rpc("change_job_status", { p_job_id: jobId, p_status: input.status });
        if (r.error) throw r.error;
      }
    } else {
      const res = await supabase
        .from("jobs")
        .insert({ ...row, status: input.status, user_id: user.id })
        .select("id")
        .single();
      jobId = check(res).id;
    }

    // Contacts: replace the assignment set with what the form submitted.
    if (formData.has("contacts_submitted")) {
      const { error: delErr } = await supabase.from("job_contacts").delete().eq("job_id", jobId);
      if (delErr) throw delErr;
      if (input.contact_ids.length) {
        const { error: insErr } = await supabase
          .from("job_contacts")
          .insert(input.contact_ids.map((contact_id) => ({ job_id: jobId, contact_id, user_id: user.id })));
        if (insErr) throw insErr;
      }
    }

    // Optional CV association → immutable snapshot.
    if (input.cv_version_id) {
      await createCvSnapshot(supabase, user.id, jobId, input.cv_version_id);
    }

    // Follow-ups follow the (possibly new) status.
    if (!editingId || previousStatus !== input.status) {
      const job = check(await supabase.from("jobs").select("applied_at").eq("id", jobId).single());
      await syncFollowUps(supabase, user.id, {
        id: jobId,
        title: input.title,
        status: input.status,
        applied_at: job.applied_at,
        company_name: companyName,
      });
    }

    revalidateJobs(jobId);
    if (companyId) revalidatePath(`/companies/${companyId}`);
    return ok({ id: jobId });
  } catch (err) {
    return handleActionError("jobs.save", err);
  }
}

export async function changeStatusAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ created: number; cancelled: number }>> {
  try {
    const user = await requireUser();
    const parsed = statusChangeSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const { job_id, status, note } = parsed.data;
    const supabase = await createClient();
    const job = check(
      await supabase.rpc("change_job_status", { p_job_id: job_id, p_status: status, p_note: note ?? undefined }),
    );
    const company = check(await supabase.from("companies").select("name").eq("id", job.company_id).single());
    const result = await syncFollowUps(supabase, user.id, {
      id: job.id,
      title: job.title,
      status: job.status,
      applied_at: job.applied_at,
      company_name: company.name,
    });
    revalidateJobs(job_id);
    return ok(result);
  } catch (err) {
    return handleActionError("jobs.status", err);
  }
}

/** Convenience wrapper for kanban / quick status selects (no note). */
export async function quickStatusAction(jobId: string, status: string) {
  const fd = new FormData();
  fd.set("job_id", jobId);
  fd.set("status", status);
  return changeStatusAction(null, fd);
}

export async function deleteJobAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const [snapshots, interviews] = await Promise.all([
      supabase.from("job_cv_snapshots").select("storage_path").eq("job_id", id),
      supabase.from("interviews").select("interview_documents(storage_path)").eq("job_id", id),
    ]);
    const rows = check(await supabase.from("jobs").delete().eq("id", id).select("id, company_id"));
    if (rows.length === 0) return fail("not_found");
    // Remove stored files after the rows are gone (DB first; storage failure leaves only orphans).
    const snapPaths = (snapshots.data ?? []).map((s) => s.storage_path);
    const docPaths = (interviews.data ?? []).flatMap((i) => i.interview_documents.map((d) => d.storage_path));
    if (snapPaths.length) await supabase.storage.from("cv-snapshots").remove(snapPaths);
    if (docPaths.length) await supabase.storage.from("interview-docs").remove(docPaths);
    await audit(supabase, user.id, "job.deleted", { type: "job", id });
    revalidateJobs();
    if (rows[0]?.company_id) revalidatePath(`/companies/${rows[0].company_id}`);
    return ok();
  } catch (err) {
    return handleActionError("jobs.delete", err);
  }
}

export async function attachCvAction(jobId: string, cvVersionId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(jobId).success || !idSchema.safeParse(cvVersionId).success) return fail("not_found");
    const supabase = await createClient();
    await createCvSnapshot(supabase, user.id, jobId, cvVersionId);
    revalidatePath(`/jobs/${jobId}`);
    revalidatePath("/cvs");
    return ok();
  } catch (err) {
    return handleActionError("jobs.attach_cv", err);
  }
}

export async function assignContactAction(jobId: string, contactId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(jobId).success || !idSchema.safeParse(contactId).success) return fail("not_found");
    const supabase = await createClient();
    const { error } = await supabase
      .from("job_contacts")
      .upsert({ job_id: jobId, contact_id: contactId, user_id: user.id }, { ignoreDuplicates: true });
    if (error) throw error;
    revalidatePath(`/jobs/${jobId}`);
    return ok();
  } catch (err) {
    return handleActionError("jobs.assign_contact", err);
  }
}

export async function unassignContactAction(jobId: string, contactId: string): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(jobId).success || !idSchema.safeParse(contactId).success) return fail("not_found");
    const supabase = await createClient();
    const { error } = await supabase.from("job_contacts").delete().eq("job_id", jobId).eq("contact_id", contactId);
    if (error) throw error;
    revalidatePath(`/jobs/${jobId}`);
    return ok();
  } catch (err) {
    return handleActionError("jobs.unassign_contact", err);
  }
}

export async function planFollowUpsAction(jobId: string): Promise<ActionResult<{ created: number }>> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(jobId).success) return fail("not_found");
    const supabase = await createClient();
    const job = check(
      await supabase.from("jobs").select("id, title, status, applied_at, company:companies(name)").eq("id", jobId).single(),
    );
    if (!job.applied_at) return fail("no_job_date");
    const res = await syncFollowUps(
      supabase,
      user.id,
      { id: job.id, title: job.title, status: job.status, applied_at: job.applied_at, company_name: job.company?.name ?? "" },
      { force: true },
    );
    revalidateJobs(jobId);
    return ok({ created: res.created });
  } catch (err) {
    return handleActionError("jobs.plan_followups", err);
  }
}
