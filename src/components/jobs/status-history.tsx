"use client";

import { HistoryIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { useI18n } from "@/lib/i18n/client";
import { interpolate } from "@/lib/i18n/config";
import { formatDateTime } from "@/lib/i18n/format";
import type { JobStatus } from "@/lib/domain/status";
import { StatusBadge } from "./status-badge";

export function StatusHistory({
  history,
}: {
  history: { id: string; from_status: JobStatus | null; to_status: JobStatus; note: string | null; changed_at: string }[];
}) {
  const { t, locale } = useI18n();
  if (history.length === 0) return <EmptyState compact icon={HistoryIcon} title={t.jobs.historyEmpty} />;
  return (
    <ol className="relative grid gap-4 border-s ps-6" aria-label={t.jobs.history}>
      {history.map((h) => (
        <li key={h.id} className="relative">
          <span className="absolute -start-[1.95rem] top-1 size-3 rounded-full bg-primary ring-4 ring-background" aria-hidden />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={h.to_status} />
            <time dateTime={h.changed_at} className="text-xs text-muted-foreground">
              {formatDateTime(h.changed_at, locale)}
            </time>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {h.from_status
              ? interpolate(t.jobs.historyFrom, { from: t.status[h.from_status], to: t.status[h.to_status] })
              : interpolate(t.jobs.historyCreated, { to: t.status[h.to_status] })}
          </p>
          {h.note ? (
            <p className="mt-1 rounded-lg bg-muted px-3 py-2 text-sm whitespace-pre-wrap" dir="auto">
              {h.note}
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
