import "server-only";
import { createClient } from "@/lib/supabase/server";

const REMINDER_FIELDS = "id, type, title, message, due_at, offset_days, status, completed_at, job_id, interview_id, created_at";

export async function listJobReminders(jobId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reminders")
    .select(REMINDER_FIELDS)
    .eq("job_id", jobId)
    .neq("status", "cancelled")
    .order("due_at");
  if (error) throw error;
  return data;
}

export async function listJobTasks(jobId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, description, due_at, completed_at, job_id, created_at")
    .eq("job_id", jobId)
    .order("completed_at", { ascending: true, nullsFirst: true })
    .order("due_at", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data;
}

export type ReminderRow = Awaited<ReturnType<typeof listJobReminders>>[number];
export type TaskRow = Awaited<ReturnType<typeof listJobTasks>>[number];

export async function listOpenReminders() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reminders")
    .select(`${REMINDER_FIELDS}, job:jobs(id, title, applied_at, status, company:companies(name))`)
    .eq("status", "pending")
    .order("due_at")
    .limit(300);
  if (error) throw error;
  return data;
}

export async function listRecentlyCompletedReminders() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reminders")
    .select(`${REMINDER_FIELDS}, job:jobs(id, title, applied_at, status, company:companies(name))`)
    .in("status", ["done", "dismissed"])
    .order("completed_at", { ascending: false, nullsFirst: false })
    .limit(30);
  if (error) throw error;
  return data;
}

export type OpenReminderRow = Awaited<ReturnType<typeof listOpenReminders>>[number];

export async function listAllTasks() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, description, due_at, completed_at, job_id, created_at, job:jobs(id, title, company:companies(name))")
    .order("completed_at", { ascending: true, nullsFirst: true })
    .order("due_at", { ascending: true, nullsFirst: false })
    .limit(300);
  if (error) throw error;
  return data;
}

export type TaskListRow = Awaited<ReturnType<typeof listAllTasks>>[number];
