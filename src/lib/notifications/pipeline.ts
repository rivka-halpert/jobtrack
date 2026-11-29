import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { planNotifications, type NotificationPrefs } from "@/lib/domain/notifications";
import { dictionaries, resolveLocale } from "@/lib/i18n/config";
import { logger } from "@/lib/logger";

type Client = SupabaseClient<Database>;

/**
 * Generates due notifications for one user. Works with the user-scoped client
 * (RLS) or the admin client (cron) — every query is filtered by user_id explicitly.
 * Returns the number of rows newly inserted.
 */
export async function generateNotificationsForUser(
  supabase: Client,
  userId: string,
  now: Date = new Date(),
): Promise<number> {
  const { data: settings, error: settingsError } = await supabase
    .from("user_settings")
    .select(
      "locale, email_notifications, notify_followups, notify_interviews, notify_overdue_tasks, notify_custom, interview_reminder_hours",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (settingsError || !settings) {
    if (settingsError) logger.warn("notifications.settings_failed", { code: settingsError.code });
    return 0;
  }

  const nowIso = now.toISOString();
  const horizonIso = new Date(now.getTime() + settings.interview_reminder_hours * 3_600_000).toISOString();

  const [reminders, interviews, tasks] = await Promise.all([
    supabase
      .from("reminders")
      .select("id, type, title, message, due_at, job_id, job:jobs(title, company:companies(name))")
      .eq("user_id", userId)
      .eq("status", "pending")
      .lte("due_at", nowIso)
      .limit(200),
    supabase
      .from("interviews")
      .select("id, scheduled_at, job_id, job:jobs(title, company:companies(name))")
      .eq("user_id", userId)
      .gte("scheduled_at", nowIso)
      .lte("scheduled_at", horizonIso)
      .limit(50),
    supabase
      .from("tasks")
      .select("id, title, due_at, job_id")
      .eq("user_id", userId)
      .is("completed_at", null)
      .not("due_at", "is", null)
      .lt("due_at", nowIso)
      .limit(200),
  ]);

  for (const r of [reminders, interviews, tasks]) {
    if (r.error) {
      logger.warn("notifications.query_failed", { code: r.error.code });
      return 0;
    }
  }

  const prefs: NotificationPrefs = settings;
  const t = dictionaries[resolveLocale(settings.locale)];

  const candidates = planNotifications({
    now,
    prefs,
    t,
    reminders: (reminders.data ?? []).map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      message: r.message,
      due_at: r.due_at,
      job_id: r.job_id,
      job_title: r.job?.title ?? null,
      company_name: r.job?.company?.name ?? null,
    })),
    interviews: (interviews.data ?? []).map((i) => ({
      id: i.id,
      scheduled_at: i.scheduled_at,
      job_id: i.job_id,
      job_title: i.job?.title ?? "",
      company_name: i.job?.company?.name ?? "",
    })),
    tasks: (tasks.data ?? []).flatMap((task) =>
      task.due_at ? [{ id: task.id, title: task.title, due_at: task.due_at, job_id: task.job_id }] : [],
    ),
  });

  if (candidates.length === 0) return 0;

  const { data: inserted, error } = await supabase
    .from("notifications")
    .upsert(
      candidates.map((c) => ({ ...c, user_id: userId })),
      { onConflict: "user_id,dedupe_key", ignoreDuplicates: true },
    )
    .select("id");
  if (error) {
    logger.warn("notifications.insert_failed", { code: error.code });
    return 0;
  }
  return inserted?.length ?? 0;
}
