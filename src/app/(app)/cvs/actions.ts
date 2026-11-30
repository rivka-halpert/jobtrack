"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient, type SupabaseServerClient } from "@/lib/supabase/server";
import { fail, ok, validationFail, type ActionResult } from "@/lib/actions";
import { check, handleActionError } from "@/lib/action-utils";
import { cvMetaSchema } from "@/lib/validation/entities";
import { formToObject } from "@/lib/validation/common";
import { EXT_BY_KIND, validateUpload } from "@/lib/files/validate";
import { sha256Hex } from "@/lib/cv/snapshot";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

const idSchema = z.uuid();

async function clearDefault(supabase: SupabaseServerClient, exceptId?: string) {
  let q = supabase.from("cv_versions").update({ is_default: false }).eq("is_default", true);
  if (exceptId) q = q.neq("id", exceptId);
  const { error } = await q;
  if (error) throw error;
}

export async function uploadCvAction(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    if (!rateLimit(`upload:${user.id}`, LIMITS.upload.limit, LIMITS.upload.windowMs).allowed) return fail("rate_limited");
    const parsed = cvMetaSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const file = formData.get("file");
    const v = await validateUpload(file instanceof File ? file : null, ["pdf", "docx"]);
    if (!v.ok) return fail("validation", { file: [v.error] });

    const supabase = await createClient();
    const id = randomUUID();
    const path = `${user.id}/${id}.${EXT_BY_KIND[v.kind]}`;
    const up = await supabase.storage.from("cvs").upload(path, v.bytes, { contentType: v.mime, upsert: false });
    if (up.error) throw { code: "storage_upload", message: up.error.message };

    if (parsed.data.is_default) await clearDefault(supabase);
    const ins = await supabase
      .from("cv_versions")
      .insert({
        id,
        user_id: user.id,
        ...parsed.data,
        storage_path: path,
        file_name: v.safeName,
        mime_type: v.mime,
        size_bytes: v.bytes.byteLength,
        sha256: sha256Hex(v.bytes),
      })
      .select("id")
      .single();
    if (ins.error) {
      await supabase.storage.from("cvs").remove([path]);
      throw ins.error;
    }
    await audit(supabase, user.id, "cv.uploaded", { type: "cv_version", id }, { language: parsed.data.language });
    revalidatePath("/cvs");
    return ok({ id });
  } catch (err) {
    return handleActionError("cvs.upload", err);
  }
}

export async function updateCvAction(_prev: unknown, formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const id = formData.get("id");
    if (typeof id !== "string" || !idSchema.safeParse(id).success) return fail("not_found");
    const parsed = cvMetaSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const supabase = await createClient();
    if (parsed.data.is_default) await clearDefault(supabase, id);
    const row = check(await supabase.from("cv_versions").update(parsed.data).eq("id", id).select("id").single());
    await audit(supabase, user.id, "cv.updated", { type: "cv_version", id });
    revalidatePath("/cvs");
    return ok({ id: row.id });
  } catch (err) {
    return handleActionError("cvs.update", err);
  }
}

export async function setDefaultCvAction(id: string): Promise<ActionResult> {
  try {
    await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    await clearDefault(supabase, id);
    const rows = check(await supabase.from("cv_versions").update({ is_default: true }).eq("id", id).select("id"));
    if (rows.length === 0) return fail("not_found");
    revalidatePath("/cvs");
    return ok();
  } catch (err) {
    return handleActionError("cvs.default", err);
  }
}

/** Deletes the version and its file. Snapshots already sent to jobs are separate copies and stay intact. */
export async function deleteCvAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const rows = check(await supabase.from("cv_versions").delete().eq("id", id).select("storage_path"));
    if (rows.length === 0) return fail("not_found");
    const { error } = await supabase.storage.from("cvs").remove([rows[0]!.storage_path]);
    if (error) {
      // Row is gone; orphaned object is harmless (private bucket). Logged by audit metadata.
      await audit(supabase, user.id, "cv.deleted", { type: "cv_version", id }, { storage_cleanup: "failed" });
    } else {
      await audit(supabase, user.id, "cv.deleted", { type: "cv_version", id });
    }
    revalidatePath("/cvs");
    return ok();
  } catch (err) {
    return handleActionError("cvs.delete", err);
  }
}
