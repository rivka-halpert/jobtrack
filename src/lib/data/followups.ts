import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";
import { planFollowUps } from "@/lib/domain/followups";
import { startsFollowUps, stopsFollowUps, type JobStatus } from "@/lib/domain/status";
import { dictionaries, interpolate, resolveLocale } from "@/lib/i18n/config";

/**
 * Keep follow-up reminders consistent with a job's status:
 * - submitted & no response → plan missing reminders (if auto-create is on, or `force`)
 * - response / closed / back to saved → cancel pending follow-ups
 * Returns the number of reminders created and cancelled.
 */
export async function syncFollowUps(
  supabase: SupabaseServerClient,
  userId: string,
  job: { id: string; title: string; status: JobStatus; applied_at: string | null; company_name: string },
  opts: { force?: boolean; now?: Date } = {},
): Promise<{ created: number; cancelled: number }> {
  if (stopsFollowUps(job.status)) {
    const { data, error } = await supabase
      .from("reminders")
      .update({ status: "cancelled" })
      .eq("job_id", job.id)
      .eq("type", "follow_up")
      .eq("status", "pending")
      .select("id");
    if (error) throw error;
    return { created: 0, cancelled: data.length };
  }

  if (!startsFollowUps(job.status) || !job.applied_at) return { created: 0, cancelled: 0 };

  const { data: settings, error: sErr } = await supabase
    .from("user_settings")
    .select("followup_intervals, followup_auto_create, locale")
    .eq("user_id", userId)
    .single();
  if (sErr) throw sErr;
  if (!settings.followup_auto_create && !opts.force) return { created: 0, cancelled: 0 };

  const { data: existing, error: eErr } = await supabase
    .from("reminders")
    .select("offset_days, status")
    .eq("job_id", job.id)
    .eq("type", "follow_up");
  if (eErr) throw eErr;
  // Don't re-plan offsets the user already handled (done/dismissed) or that are pending.
  const handled = new Set(existing.filter((r) => r.status !== "cancelled").map((r) => r.offset_days));

  const t = dictionaries[resolveLocale(settings.locale)];
  const planned = planFollowUps(job.applied_at, settings.followup_intervals, opts.now).filter(
    (p) => !handled.has(p.offset_days),
  );
  if (planned.length === 0) return { created: 0, cancelled: 0 };

  const { data, error } = await supabase
    .from("reminders")
    .insert(
      planned.map((p) => ({
        user_id: userId,
        job_id: job.id,
        type: "follow_up" as const,
        title: interpolate(t.followups.followupTitle, { title: job.title, company: job.company_name }),
        message: interpolate(t.followups.daysAfter, { days: p.offset_days }),
        due_at: p.due_at,
        offset_days: p.offset_days,
      })),
    )
    .select("id");
  if (error) throw error;
  return { created: data.length, cancelled: 0 };
}
