import type { Metadata } from "next";
import { BellPlusIcon, ListChecksIcon, ListPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ReminderDialog, TaskDialog } from "@/components/followups/dialogs";
import { ReminderItem, TaskItem } from "@/components/followups/items";
import { getI18n } from "@/lib/i18n/server";
import { listAllTasks, listOpenReminders, listRecentlyCompletedReminders } from "@/lib/data/reminders";
import { listJobOptions } from "@/lib/data/jobs";
import { reminderBucket } from "@/lib/domain/followups";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.followups.title };
}

export default async function FollowupsPage() {
  const { t } = await getI18n();
  const [open, done, tasks, jobs] = await Promise.all([
    listOpenReminders(),
    listRecentlyCompletedReminders(),
    listAllTasks(),
    listJobOptions(),
  ]);
  const now = new Date();
  const groups = {
    overdue: open.filter((r) => reminderBucket(r, now) === "overdue"),
    today: open.filter((r) => reminderBucket(r, now) === "today"),
    upcoming: open.filter((r) => reminderBucket(r, now) === "upcoming"),
  };
  const openTasks = tasks.filter((x) => !x.completed_at);
  const doneTasks = tasks.filter((x) => x.completed_at).slice(0, 20);

  const section = (title: string, items: typeof open, tone?: "danger") =>
    items.length ? (
      <section className="grid gap-2" aria-label={title}>
        <h3 className={tone === "danger" ? "text-sm font-semibold text-destructive" : "text-sm font-semibold text-muted-foreground"}>
          {title} ({items.length})
        </h3>
        <ul className="grid gap-2">
          {items.map((r) => (
            <ReminderItem key={r.id} r={r} showJob />
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <>
      <PageHeader
        title={t.followups.title}
        description={t.followups.subtitle}
        actions={
          <>
            <ReminderDialog
              jobs={jobs}
              trigger={
                <Button variant="outline" size="lg">
                  <BellPlusIcon aria-hidden />
                  {t.followups.newReminder}
                </Button>
              }
            />
            <TaskDialog
              jobs={jobs}
              trigger={
                <Button size="lg">
                  <ListPlusIcon aria-hidden />
                  {t.followups.newTask}
                </Button>
              }
            />
          </>
        }
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid content-start gap-5">
          <h2 className="text-lg font-semibold">{t.followups.reminders}</h2>
          {open.length === 0 ? <EmptyState compact icon={ListChecksIcon} title={t.followups.empty} /> : null}
          {section(t.followups.overdue, groups.overdue, "danger")}
          {section(t.followups.dueToday, groups.today)}
          {section(t.followups.upcoming, groups.upcoming)}
          {section(t.followups.completed, done)}
        </div>
        <div className="grid content-start gap-5">
          <h2 className="text-lg font-semibold">{t.followups.tasks}</h2>
          {openTasks.length === 0 ? (
            <EmptyState compact title={t.followups.tasksEmpty} />
          ) : (
            <ul className="grid gap-2">
              {openTasks.map((task) => (
                <TaskItem key={task.id} task={task} showJob />
              ))}
            </ul>
          )}
          {doneTasks.length ? (
            <section className="grid gap-2" aria-label={t.followups.completed}>
              <h3 className="text-sm font-semibold text-muted-foreground">{t.followups.completed}</h3>
              <ul className="grid gap-2">
                {doneTasks.map((task) => (
                  <TaskItem key={task.id} task={task} showJob />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
