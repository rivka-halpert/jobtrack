import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";

export function extensionFor(mime: string): string {
  return mime === "application/pdf" ? "pdf" : "docx";
}

export function sha256Hex(bytes: ArrayBuffer | Uint8Array): string {
  return createHash("sha256").update(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).digest("hex");
}

/**
 * Create an immutable copy of a CV version for a job.
 * The bytes are copied into the `cv-snapshots` bucket (never overwritten) and the
 * content hash is verified against the source version's stored hash.
 */
export async function createCvSnapshot(
  supabase: SupabaseServerClient,
  userId: string,
  jobId: string,
  cvVersionId: string,
): Promise<{ id: string }> {
  const { data: cv, error: cvError } = await supabase
    .from("cv_versions")
    .select("id, name, language, storage_path, file_name, mime_type, size_bytes, sha256")
    .eq("id", cvVersionId)
    .single();
  if (cvError) throw cvError;

  const download = await supabase.storage.from("cvs").download(cv.storage_path);
  if (download.error) throw { code: "storage_download", message: download.error.message };
  const bytes = new Uint8Array(await download.data.arrayBuffer());
  const hash = sha256Hex(bytes);
  if (hash !== cv.sha256) throw { code: "integrity", message: "CV content hash mismatch" };

  const snapshotId = randomUUID();
  const path = `${userId}/${jobId}/${snapshotId}.${extensionFor(cv.mime_type)}`;
  const upload = await supabase.storage
    .from("cv-snapshots")
    .upload(path, bytes, { contentType: cv.mime_type, upsert: false });
  if (upload.error) throw { code: "storage_upload", message: upload.error.message };

  const { data, error } = await supabase
    .from("job_cv_snapshots")
    .insert({
      id: snapshotId,
      user_id: userId,
      job_id: jobId,
      cv_version_id: cv.id,
      version_name: cv.name,
      language: cv.language,
      storage_path: path,
      file_name: cv.file_name,
      mime_type: cv.mime_type,
      size_bytes: bytes.byteLength,
      sha256: hash,
    })
    .select("id")
    .single();
  if (error) {
    await supabase.storage.from("cv-snapshots").remove([path]);
    throw error;
  }
  await audit(supabase, userId, "cv.snapshot_created", { type: "job", id: jobId }, { cv_version_id: cv.id });
  return data;
}
