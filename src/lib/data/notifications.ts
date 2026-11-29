import "server-only";
import { createClient } from "@/lib/supabase/server";
import { generateNotificationsForUser } from "@/lib/notifications/pipeline";
import { logger } from "@/lib/logger";

export async function syncInAppNotifications(userId: string) {
  try {
    const supabase = await createClient();
    await generateNotificationsForUser(supabase, userId);
  } catch (err) {
    // Never block page rendering because of notification generation.
    logger.error("notifications.sync_failed", err);
  }
}

export async function countUnreadNotifications(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) {
    logger.warn("notifications.count_failed", { code: error.code });
    return 0;
  }
  return count ?? 0;
}

export async function listNotifications(limit = 100) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, email_status, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}
