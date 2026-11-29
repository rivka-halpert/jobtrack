import { interpolate, type Dictionary } from "@/lib/i18n/config";

export type NotificationType = "follow_up" | "interview" | "task_overdue" | "custom" | "system";

export interface DueReminder {
  id: string;
  type: "follow_up" | "interview" | "task" | "custom";
  title: string;
  message: string | null;
  due_at: string;
  job_id: string | null;
  job_title: string | null;
  company_name: string | null;
}

export interface UpcomingInterview {
  id: string;
  scheduled_at: string;
  job_id: string;
  job_title: string;
  company_name: string;
}

export interface OverdueTask {
  id: string;
  title: string;
  due_at: string;
  job_id: string | null;
}

export interface NotificationPrefs {
  email_notifications: boolean;
  notify_followups: boolean;
  notify_interviews: boolean;
  notify_overdue_tasks: boolean;
  notify_custom: boolean;
  interview_reminder_hours: number;
}

export interface NotificationCandidate {
  type: NotificationType;
  title: string;
  body: string | null;
  link: string;
  dedupe_key: string;
  reminder_id: string | null;
  email_status: "pending" | "skipped";
}

/**
 * Decide which notifications should exist right now.
 * Deterministic dedupe keys (no "now" inside) guarantee that running this any
 * number of times never creates duplicates (unique index on user_id+dedupe_key).
 */
export function planNotifications(input: {
  now: Date;
  reminders: DueReminder[];
  interviews: UpcomingInterview[];
  tasks: OverdueTask[];
  prefs: NotificationPrefs;
  t: Dictionary;
}): NotificationCandidate[] {
  const { now, reminders, interviews, tasks, prefs, t } = input;
  const out: NotificationCandidate[] = [];
  const email = (enabled: boolean) => (prefs.email_notifications && enabled ? "pending" : "skipped");

  for (const r of reminders) {
    if (new Date(r.due_at).getTime() > now.getTime()) continue;
    const vars = { title: r.job_title ?? r.title, company: r.company_name ?? "" };
    if (r.type === "follow_up") {
      if (!prefs.notify_followups) continue;
      out.push({
        type: "follow_up",
        title: interpolate(t.notifications.followupDue, vars),
        body: r.message,
        link: r.job_id ? `/jobs/${r.job_id}?tab=followups` : "/followups",
        dedupe_key: `reminder:${r.id}`,
        reminder_id: r.id,
        email_status: email(true),
      });
    } else {
      // interview / task / custom reminders created by the user
      if (!prefs.notify_custom) continue;
      out.push({
        type: "custom",
        title: interpolate(t.notifications.customDue, { title: r.title }),
        body: r.message,
        link: r.job_id ? `/jobs/${r.job_id}` : "/followups",
        dedupe_key: `reminder:${r.id}`,
        reminder_id: r.id,
        email_status: email(true),
      });
    }
  }

  if (prefs.notify_interviews) {
    const horizon = now.getTime() + prefs.interview_reminder_hours * 3_600_000;
    for (const i of interviews) {
      const at = new Date(i.scheduled_at).getTime();
      if (at < now.getTime() || at > horizon) continue;
      out.push({
        type: "interview",
        title: interpolate(t.notifications.interviewSoon, { title: i.job_title, company: i.company_name }),
        body: null,
        link: `/jobs/${i.job_id}?tab=interviews`,
        // Rescheduling produces a new key, so the user is notified about the new time.
        dedupe_key: `interview:${i.id}:${new Date(i.scheduled_at).toISOString()}`,
        reminder_id: null,
        email_status: email(true),
      });
    }
  }

  if (prefs.notify_overdue_tasks) {
    for (const task of tasks) {
      if (new Date(task.due_at).getTime() >= now.getTime()) continue;
      out.push({
        type: "task_overdue",
        title: interpolate(t.notifications.taskOverdue, { title: task.title }),
        body: null,
        link: task.job_id ? `/jobs/${task.job_id}?tab=followups` : "/followups",
        dedupe_key: `task-overdue:${task.id}:${new Date(task.due_at).toISOString()}`,
        reminder_id: null,
        email_status: email(true),
      });
    }
  }

  return out;
}
