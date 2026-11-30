"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { BellRingIcon, CheckIcon, Undo2Icon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/confirm-delete";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { formatDateTime } from "@/lib/i18n/format";
import { reminderBucket } from "@/lib/domain/followups";
import { deleteReminderAction, deleteTaskAction, setReminderStatusAction, toggleTaskAction } from "@/app/(app)/followups/actions";
import { cn } from "@/lib/utils";
import { useNow } from "@/lib/use-now";

export interface ReminderView {
  id: string;
  type: "follow_up" | "interview" | "task" | "custom";
  title: string;
  message: string | null;
  due_at: string;
  status: "pending" | "done" | "dismissed" | "cancelled";
  job?: { id: string; title: string; company: { name: string } | null } | null;
}

function useRun() {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success?: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        if (success) toast.success(success);
      } else toast.error(translateActionError(t, r.error ?? "unknown"));
    });
  return { pending, run };
}

export function ReminderItem({ r, showJob, extra }: { r: ReminderView; showJob?: boolean; extra?: React.ReactNode }) {
  const { t, locale } = useI18n();
  const { pending, run } = useRun();
  const now = useNow();
  const bucket = reminderBucket(r, new Date(now));
  const typeLabel = r.type === "follow_up" ? t.notifications.types.follow_up : t.notifications.types.custom;

  return (
    <li className={cn("flex flex-wrap items-start justify-between gap-2 rounded-lg border bg-card p-3", r.status !== "pending" && "opacity-60")}>
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg",
            bucket === "overdue" ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground",
          )}
        >
          <BellRingIcon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium" dir="auto">
            {r.title}
          </p>
          <p className="text-xs text-muted-foreground">
            {typeLabel} · <time dateTime={r.due_at}>{formatDateTime(r.due_at, locale)}</time>
            {bucket === "overdue" ? <span className="font-medium text-destructive"> · {t.followups.overdue}</span> : null}
          </p>
          {r.message ? <p className="mt-0.5 text-xs text-muted-foreground" dir="auto">{r.message}</p> : null}
          {showJob && r.job ? (
            <Link href={`/jobs/${r.job.id}?tab=followups`} className="text-xs text-primary hover:underline" dir="auto">
              {r.job.title} — {r.job.company?.name}
            </Link>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {extra}
        {r.status === "pending" ? (
          <>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setReminderStatusAction(r.id, "done"), t.common.done)}>
              <CheckIcon aria-hidden />
              {t.common.markDone}
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label={t.common.dismiss} disabled={pending} onClick={() => run(() => setReminderStatusAction(r.id, "dismissed"))}>
              <XIcon aria-hidden />
            </Button>
          </>
        ) : (
          <Button size="icon-sm" variant="ghost" aria-label={t.common.back} disabled={pending} onClick={() => run(() => setReminderStatusAction(r.id, "pending"))}>
            <Undo2Icon aria-hidden />
          </Button>
        )}
        <ConfirmDelete action={deleteReminderAction.bind(null, r.id)} size="icon-sm" />
      </div>
    </li>
  );
}

export interface TaskView {
  id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  completed_at: string | null;
  job?: { id: string; title: string; company: { name: string } | null } | null;
}

export function TaskItem({ task, showJob }: { task: TaskView; showJob?: boolean }) {
  const { t, locale } = useI18n();
  const { pending, run } = useRun();
  const done = Boolean(task.completed_at);
  const now = useNow();
  const overdue = !done && task.due_at && new Date(task.due_at).getTime() < now;
  return (
    <li className="flex items-start justify-between gap-2 rounded-lg border bg-card p-3">
      <label className="flex min-w-0 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4 accent-primary"
          checked={done}
          disabled={pending}
          onChange={(e) => run(() => toggleTaskAction(task.id, e.target.checked))}
        />
        <span className="min-w-0">
          <span className={cn("block text-sm font-medium", done && "text-muted-foreground line-through")} dir="auto">
            {task.title}
          </span>
          {task.due_at ? (
            <span className={cn("block text-xs", overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
              {formatDateTime(task.due_at, locale)}
              {overdue ? ` · ${t.followups.overdue}` : ""}
            </span>
          ) : null}
          {task.description ? <span className="block text-xs text-muted-foreground" dir="auto">{task.description}</span> : null}
          {showJob && task.job ? (
            <Link href={`/jobs/${task.job.id}?tab=followups`} className="text-xs text-primary hover:underline" dir="auto">
              {task.job.title} — {task.job.company?.name}
            </Link>
          ) : null}
        </span>
      </label>
      <ConfirmDelete action={deleteTaskAction.bind(null, task.id)} size="icon-sm" />
    </li>
  );
}
