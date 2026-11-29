import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { logger } from "@/lib/logger";

export type AuditAction =
  | "auth.login"
  | "auth.logout"
  | "auth.password_reset_requested"
  | "auth.password_updated"
  | "cv.uploaded"
  | "cv.updated"
  | "cv.deleted"
  | "cv.snapshot_created"
  | "job.deleted"
  | "company.deleted"
  | "contact.deleted"
  | "interview.deleted"
  | "interview_doc.uploaded"
  | "interview_doc.deleted"
  | "settings.updated";

/**
 * Append an audit entry. Metadata must not contain personal document content.
 * Failures are logged but never break the user operation.
 */
export async function audit(
  supabase: SupabaseServerClient,
  userId: string,
  action: AuditAction,
  entity?: { type: string; id?: string | null },
  metadata: Record<string, Json> = {},
) {
  const { error } = await supabase.from("audit_logs").insert({
    user_id: userId,
    action,
    entity: entity?.type ?? null,
    entity_id: entity?.id ?? null,
    metadata,
  });
  if (error) logger.warn("audit.insert_failed", { action, code: error.code });
}
