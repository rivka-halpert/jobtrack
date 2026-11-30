"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { BellPlusIcon, CalendarPlusIcon, ListPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { useI18n } from "@/lib/i18n/client";
import { interpolate } from "@/lib/i18n/config";
import { translateActionError } from "@/lib/i18n/errors";
import { planFollowUpsAction } from "@/app/(app)/jobs/actions";
import type { JobStatus } from "@/lib/domain/status";
import { ReminderDialog, TaskDialog } from "./dialogs";
import { ReminderItem, TaskItem, type ReminderView, type TaskView } from "./items";
import { MessageComposer } from "./message-composer";
import type { AiAvailability } from "@/components/jobs/import-panel";

export function JobFollowups({
  job,
  reminders,
  tasks,
  ai,
}: {
  job: {
    id: string;
    title: string;
    status: JobStatus;
    applied_at: string | null;
    company: string;
    contacts: { id: string; full_name: string; email: string | null }[];
  };
  reminders: ReminderView[];
  tasks: TaskView[];
  ai: AiAvailability;
}) {
  const { t } = useI18n();
  const [pending, start] = useTransition();

  const plan = () =>
    start(async () => {
      const r = await planFollowUpsAction(job.id);
      if (r.ok) toast.success(interpolate(t.followups.planned, { count: r.data.created }));
      else toast.error(translateActionError(t, r.error, { no_job_date: t.followups.noJobDate }));
    });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{t.followups.reminders}</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={plan} disabled={pending}>
              <CalendarPlusIcon aria-hidden />
              {t.followups.planFollowups}
            </Button>
            <ReminderDialog
              jobId={job.id}
              trigger={
                <Button variant="ghost" size="sm">
                  <BellPlusIcon aria-hidden />
                  {t.followups.newReminder}
                </Button>
              }
            />
          </div>
        </CardHeader>
        <CardContent className="grid gap-3">
          <MessageComposer jobId={job.id} contacts={job.contacts} ai={ai} />
          {reminders.length === 0 ? (
            <EmptyState compact title={t.followups.empty} />
          ) : (
            <ul className="grid gap-2">
              {reminders.map((r) => (
                <ReminderItem key={r.id} r={r} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>{t.followups.tasks}</CardTitle>
          <TaskDialog
            jobId={job.id}
            trigger={
              <Button variant="ghost" size="sm">
                <ListPlusIcon aria-hidden />
                {t.followups.newTask}
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <EmptyState compact title={t.followups.tasksEmpty} />
          ) : (
            <ul className="grid gap-2">
              {tasks.map((task) => (
                <TaskItem key={task.id} task={task} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
