import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function listCvs() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cv_versions")
    .select("id, name, language, category, tags, description, file_name, mime_type, size_bytes, is_default, created_at, updated_at, job_cv_snapshots(count)")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((c) => ({ ...c, usedIn: c.job_cv_snapshots[0]?.count ?? 0 }));
}

export type CvRow = Awaited<ReturnType<typeof listCvs>>[number];

export async function listCvOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cv_versions")
    .select("id, name, language, is_default")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
