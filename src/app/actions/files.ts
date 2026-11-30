"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { handleActionError } from "@/lib/action-utils";

const SIGNED_URL_TTL = 120; // seconds

const input = z.object({
  kind: z.enum(["cv", "snapshot", "interview_doc"]),
  id: z.uuid(),
  download: z.boolean().default(false),
});

/**
 * Short-lived signed URL for a private file. The row lookup goes through RLS,
 * so a user can only ever sign their own objects.
 */
export async function getFileUrlAction(raw: z.input<typeof input>): Promise<ActionResult<{ url: string }>> {
  try {
    await requireUser();
    const parsed = input.safeParse(raw);
    if (!parsed.success) return fail("not_found");
    const { kind, id, download } = parsed.data;
    const supabase = await createClient();

    let bucket: string;
    let path: string | undefined;
    let fileName: string | undefined;
    if (kind === "cv") {
      const { data } = await supabase.from("cv_versions").select("storage_path, file_name").eq("id", id).maybeSingle();
      bucket = "cvs";
      path = data?.storage_path;
      fileName = data?.file_name;
    } else if (kind === "snapshot") {
      const { data } = await supabase.from("job_cv_snapshots").select("storage_path, file_name").eq("id", id).maybeSingle();
      bucket = "cv-snapshots";
      path = data?.storage_path;
      fileName = data?.file_name;
    } else {
      const { data } = await supabase.from("interview_documents").select("storage_path, file_name").eq("id", id).maybeSingle();
      bucket = "interview-docs";
      path = data?.storage_path;
      fileName = data?.file_name;
    }
    if (!path) return fail("not_found");

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, SIGNED_URL_TTL, download ? { download: fileName ?? true } : undefined);
    if (error || !data) return fail("not_found");
    return ok({ url: data.signedUrl });
  } catch (err) {
    return handleActionError("files.signed_url", err);
  }
}
