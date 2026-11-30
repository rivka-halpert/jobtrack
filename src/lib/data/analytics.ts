import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { AHistory, AInterview, AJob } from "@/lib/domain/analytics";

/** Minimal columns for all analytics computations (pure functions in lib/domain/analytics). */
export async function loadAnalyticsData(): Promise<{ jobs: AJob[]; history: AHistory[]; interviews: AInterview[] }> {
  const supabase = await createClient();
  const [jobs, history, interviews] = await Promise.all([
    supabase.from("jobs").select("id, status, applied_at, created_at, source, category, company_id").limit(10000),
    supabase.from("status_history").select("job_id, to_status, changed_at").limit(50000),
    supabase.from("interviews").select("job_id, scheduled_at").limit(10000),
  ]);
  if (jobs.error) throw jobs.error;
  if (history.error) throw history.error;
  if (interviews.error) throw interviews.error;
  return { jobs: jobs.data, history: history.data, interviews: interviews.data };
}

export async function loadDashboardWidgets() {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const [upcoming, followups, overdueTasks, recent] = await Promise.all([
    supabase
      .from("interviews")
      .select("id, scheduled_at, interview_type, meeting_url, job:jobs(id, title, company:companies(name))")
      .gte("scheduled_at", nowIso)
      .order("scheduled_at")
      .limit(5),
    supabase
      .from("reminders")
      .select("id, type, title, message, due_at, status, job:jobs(id, title, company:companies(name))")
      .eq("status", "pending")
      .eq("type", "follow_up")
      .order("due_at")
      .limit(6),
    supabase
      .from("tasks")
      .select("id, title, description, due_at, completed_at, job:jobs(id, title, company:companies(name))")
      .is("completed_at", null)
      .lt("due_at", nowIso)
      .order("due_at")
      .limit(6),
    supabase
      .from("jobs")
      .select("id, title, status, updated_at, company:companies(name)")
      .order("updated_at", { ascending: false })
      .limit(6),
  ]);
  for (const r of [upcoming, followups, overdueTasks, recent]) if (r.error) throw r.error;
  return {
    upcoming: upcoming.data ?? [],
    followups: followups.data ?? [],
    overdueTasks: overdueTasks.data ?? [],
    recent: recent.data ?? [],
  };
}
