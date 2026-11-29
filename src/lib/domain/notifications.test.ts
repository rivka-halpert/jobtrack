import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/dictionaries/en";
import { planNotifications, type NotificationPrefs } from "./notifications";

const now = new Date("2026-12-01T10:00:00Z");
const prefs: NotificationPrefs = {
  email_notifications: true,
  notify_followups: true,
  notify_interviews: true,
  notify_overdue_tasks: true,
  notify_custom: true,
  interview_reminder_hours: 24,
};

const base = { now, t: en, reminders: [], interviews: [], tasks: [], prefs };

describe("planNotifications", () => {
  it("creates a follow-up notification for a due reminder with a stable dedupe key", () => {
    const input = {
      ...base,
      reminders: [
        {
          id: "r1",
          type: "follow_up" as const,
          title: "x",
          message: null,
          due_at: "2026-12-01T09:00:00Z",
          job_id: "j1",
          job_title: "Frontend Dev",
          company_name: "Acme",
        },
      ],
    };
    const first = planNotifications(input);
    const second = planNotifications({ ...input, now: new Date("2026-12-02T10:00:00Z") });
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({
      type: "follow_up",
      title: "Time to follow up: Frontend Dev (Acme)",
      dedupe_key: "reminder:r1",
      link: "/jobs/j1?tab=followups",
      email_status: "pending",
    });
    // Running later yields the same key → DB unique index prevents a duplicate.
    expect(second[0]!.dedupe_key).toBe(first[0]!.dedupe_key);
  });

  it("ignores reminders that are not yet due", () => {
    const out = planNotifications({
      ...base,
      reminders: [
        { id: "r2", type: "follow_up", title: "x", message: null, due_at: "2026-12-05T00:00:00Z", job_id: null, job_title: null, company_name: null },
      ],
    });
    expect(out).toEqual([]);
  });

  it("notifies interviews inside the configured horizon only", () => {
    const out = planNotifications({
      ...base,
      interviews: [
        { id: "i1", scheduled_at: "2026-12-01T20:00:00Z", job_id: "j", job_title: "A", company_name: "B" },
        { id: "i2", scheduled_at: "2026-12-03T20:00:00Z", job_id: "j", job_title: "A", company_name: "B" },
        { id: "i3", scheduled_at: "2026-11-30T20:00:00Z", job_id: "j", job_title: "A", company_name: "B" },
      ],
    });
    expect(out.map((n) => n.dedupe_key)).toEqual(["interview:i1:2026-12-01T20:00:00.000Z"]);
  });

  it("flags overdue tasks", () => {
    const out = planNotifications({
      ...base,
      tasks: [
        { id: "t1", title: "Send portfolio", due_at: "2026-11-30T10:00:00Z", job_id: null },
        { id: "t2", title: "Future", due_at: "2026-12-10T10:00:00Z", job_id: null },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ type: "task_overdue", title: "Overdue task: Send portfolio" });
  });

  it("respects disabled preferences and email opt-out", () => {
    const out = planNotifications({
      ...base,
      prefs: { ...prefs, notify_overdue_tasks: false, email_notifications: false },
      tasks: [{ id: "t1", title: "x", due_at: "2026-11-30T10:00:00Z", job_id: null }],
      reminders: [
        { id: "r3", type: "custom", title: "Call Dana", message: "hi", due_at: "2026-11-30T10:00:00Z", job_id: null, job_title: null, company_name: null },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ type: "custom", email_status: "skipped", title: "Reminder: Call Dana" });
  });
});
