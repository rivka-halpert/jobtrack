"use client";

import { CalendarClockIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { useI18n } from "@/lib/i18n/client";
import { InterviewDialog } from "./interview-dialog";
import { InterviewCard } from "./interview-card";
import type { ComponentProps } from "react";

type Interview = ComponentProps<typeof InterviewCard>["interview"];

export function JobInterviews({ jobId, interviews }: { jobId: string; interviews: Interview[] }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-4">
      <div className="flex justify-end">
        <InterviewDialog
          jobId={jobId}
          trigger={
            <Button>
              <PlusIcon aria-hidden />
              {t.interviews.new}
            </Button>
          }
        />
      </div>
      {interviews.length === 0 ? (
        <EmptyState compact icon={CalendarClockIcon} title={t.interviews.empty} />
      ) : (
        <ol className="relative grid gap-4 border-s ps-5" aria-label={t.interviews.title}>
          {interviews.map((i) => (
            <li key={i.id} className="relative">
              <span className="absolute -start-[1.65rem] top-6 size-3 rounded-full bg-primary ring-4 ring-background" aria-hidden />
              <InterviewCard interview={i} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
