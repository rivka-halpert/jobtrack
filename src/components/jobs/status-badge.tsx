"use client";

import { STATUS_GROUP_STYLE, statusGroup, type JobStatus } from "@/lib/domain/status";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        STATUS_GROUP_STYLE[statusGroup(status)],
        className,
      )}
    >
      {t.status[status]}
    </span>
  );
}
