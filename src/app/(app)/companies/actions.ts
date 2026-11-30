"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, validationFail, type ActionResult } from "@/lib/actions";
import { check, handleActionError } from "@/lib/action-utils";
import { companySchema, contactSchema } from "@/lib/validation/entities";
import { formToObject } from "@/lib/validation/common";
import { audit } from "@/lib/audit";
import { z } from "zod";

const idSchema = z.uuid();

export async function saveCompanyAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = companySchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const id = formData.get("id");
    const supabase = await createClient();

    if (typeof id === "string" && id) {
      if (!idSchema.safeParse(id).success) return fail("not_found");
      const res = await supabase.from("companies").update(parsed.data).eq("id", id).select("id").single();
      if (res.error?.code === "23505") return fail("company_duplicate", { name: ["required"] });
      const row = check(res);
      revalidatePath("/companies");
      revalidatePath(`/companies/${id}`);
      return ok({ id: row.id });
    }

    const res = await supabase
      .from("companies")
      .insert({ ...parsed.data, user_id: user.id })
      .select("id")
      .single();
    if (res.error?.code === "23505") return fail("company_duplicate");
    const row = check(res);
    revalidatePath("/companies");
    return ok({ id: row.id });
  } catch (err) {
    return handleActionError("companies.save", err);
  }
}

export async function deleteCompanyAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const res = await supabase.from("companies").delete().eq("id", id).select("id");
    if (res.error?.code === "23503") return fail("company_has_jobs");
    const rows = check(res);
    if (rows.length === 0) return fail("not_found");
    await audit(supabase, user.id, "company.deleted", { type: "company", id });
    revalidatePath("/companies");
    revalidatePath("/contacts");
    return ok();
  } catch (err) {
    return handleActionError("companies.delete", err);
  }
}

export async function saveContactAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = contactSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const id = formData.get("id");
    const supabase = await createClient();

    let rowId: string;
    if (typeof id === "string" && id) {
      if (!idSchema.safeParse(id).success) return fail("not_found");
      const res = await supabase.from("contacts").update(parsed.data).eq("id", id).select("id").single();
      rowId = check(res).id;
    } else {
      const res = await supabase
        .from("contacts")
        .insert({ ...parsed.data, user_id: user.id })
        .select("id")
        .single();
      rowId = check(res).id;
    }

    // Optional: assign the new contact to a job right away (from the job page).
    const jobId = formData.get("assign_job_id");
    if (typeof jobId === "string" && idSchema.safeParse(jobId).success) {
      await supabase
        .from("job_contacts")
        .upsert({ job_id: jobId, contact_id: rowId, user_id: user.id }, { ignoreDuplicates: true });
      revalidatePath(`/jobs/${jobId}`);
    }

    revalidatePath("/contacts");
    if (parsed.data.company_id) revalidatePath(`/companies/${parsed.data.company_id}`);
    return ok({ id: rowId });
  } catch (err) {
    return handleActionError("contacts.save", err);
  }
}

export async function deleteContactAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(await supabase.from("contacts").delete().eq("id", id).select("id, company_id"));
    if (rows.length === 0) return fail("not_found");
    await audit(supabase, user.id, "contact.deleted", { type: "contact", id });
    revalidatePath("/contacts");
    if (rows[0]?.company_id) revalidatePath(`/companies/${rows[0].company_id}`);
    return ok();
  } catch (err) {
    return handleActionError("contacts.delete", err);
  }
}
