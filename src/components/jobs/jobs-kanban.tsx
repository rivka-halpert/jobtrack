"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/ui/native-select";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { JOB_STATUSES, KANBAN_COLUMNS, type JobStatus } from "@/lib/domain/status";
import { quickStatusAction } from "@/app/(app)/jobs/actions";
import { StatusBadge } from "./status-badge";
import type { JobRowView } from "./jobs-list";
import { cn } from "@/lib/utils";

const COLUMN_TITLE: Record<string, (t: ReturnType<typeof useI18n>["t"]) => string> = {
  saved: (t) => t.statusGroup.saved,
  noResponse: (t) => t.statusGroup.noResponse,
  contact: (t) => t.status.initial_contact,
  interviews: (t) => t.jobs.tabs.interviews,
  decision: (t) => `${t.status.waiting_decision} / ${t.status.offer}`,
  closed: (t) => t.statusGroup.closed,
};

/**
 * Kanban board. Drag-and-drop between columns is a pointer enhancement;
 * every card also has a status select so the board is fully keyboard/screen-reader usable.
 */
export function JobsKanban({ jobs }: { jobs: JobRowView[] }) {
  const { t } = useI18n();
  const [, startTransition] = useTransition();
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useOptimistic(jobs, (state, change: { id: string; status: JobStatus }) =>
    state.map((j) => (j.id === change.id ? { ...j, status: change.status } : j)),
  );

  const move = (id: string, status: JobStatus) => {
    const job = optimistic.find((j) => j.id === id);
    if (!job || job.status === status) return;
    startTransition(async () => {
      setOptimistic({ id, status });
      const res = await quickStatusAction(id, status);
      if (res.ok) toast.success(t.jobs.statusChanged);
      else toast.error(translateActionError(t, res.error));
    });
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
      <div className="grid auto-cols-[minmax(16rem,1fr)] grid-flow-col gap-3">
        {KANBAN_COLUMNS.map((col) => {
          const items = optimistic.filter((j) => col.statuses.includes(j.status));
          return (
            <section
              key={col.id}
              aria-labelledby={`col-${col.id}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(col.id);
              }}
              onDragLeave={() => setDragOver((c) => (c === col.id ? null : c))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/job-id");
                if (id) move(id, col.statuses[0]!);
              }}
              className={cn(
                "flex min-h-40 flex-col gap-2 rounded-xl border bg-muted/40 p-2 transition-colors",
                dragOver === col.id && "border-primary bg-accent",
              )}
            >
              <h2 id={`col-${col.id}`} className="flex items-center justify-between px-1 py-1 text-sm font-semibold">
                <span>{COLUMN_TITLE[col.id]?.(t)}</span>
                <span className="rounded-full bg-background px-2 text-xs text-muted-foreground tabular-nums">{items.length}</span>
              </h2>
              {items.map((j) => (
                <article
                  key={j.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/job-id", j.id)}
                  className="grid gap-2 rounded-lg border bg-card p-3 shadow-xs"
                >
                  <div>
                    <Link href={`/jobs/${j.id}`} className="line-clamp-2 text-sm font-medium hover:underline" dir="auto">
                      {j.title}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{j.company.name}</p>
                  </div>
                  {col.statuses.length > 1 ? <StatusBadge status={j.status} className="justify-self-start" /> : null}
                  <NativeSelect
                    aria-label={`${t.jobs.kanbanMove}: ${j.title}`}
                    value={j.status}
                    onChange={(e) => move(j.id, e.target.value as JobStatus)}
                    className="[&_select]:h-8 [&_select]:text-xs"
                  >
                    {JOB_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {t.status[s]}
                      </option>
                    ))}
                  </NativeSelect>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
