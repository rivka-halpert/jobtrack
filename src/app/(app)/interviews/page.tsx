import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClockIcon, PlusIcon, VideoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { InterviewDialog } from "@/components/interviews/interview-dialog";
import { StatusBadge } from "@/components/jobs/status-badge";
import { getI18n } from "@/lib/i18n/server";
import { formatDateTime } from "@/lib/i18n/format";
import { listAllInterviews, type InterviewListRow } from "@/lib/data/interviews";
import { listJobOptions } from "@/lib/data/jobs";
import { requestTime } from "@/lib/request-time";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.interviews.title };
}

export default async function InterviewsPage() {
  const { t, locale } = await getI18n();
  const [interviews, jobs] = await Promise.all([listAllInterviews(), listJobOptions()]);
  const now = requestTime();
  const upcoming = interviews.filter((i) => new Date(i.scheduled_at).getTime() >= now);
  const past = interviews.filter((i) => new Date(i.scheduled_at).getTime() < now).reverse();

  const timeline = (items: InterviewListRow[], title: string) => (
    <section aria-labelledby={`h-${title}`} className="grid gap-3">
      <h2 id={`h-${title}`} className="text-sm font-semibold text-muted-foreground">
        {title} ({items.length})
      </h2>
      <ol className="relative grid gap-3 border-s ps-5">
        {items.map((i) => (
          <li key={i.id} className="relative">
            <span className="absolute -start-[1.65rem] top-5 size-3 rounded-full bg-primary ring-4 ring-background" aria-hidden />
            <Card className="gap-1.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <time dateTime={i.scheduled_at} className="text-sm font-semibold">
                  {formatDateTime(i.scheduled_at, locale)}
                </time>
                {i.job ? <StatusBadge status={i.job.status} /> : null}
              </div>
              {i.job ? (
                <Link href={`/jobs/${i.job.id}?tab=interviews`} className="font-medium hover:underline" dir="auto">
                  {i.job.title} — {i.job.company?.name}
                </Link>
              ) : null}
              <p className="text-sm text-muted-foreground">
                {[t.interviewType[i.interview_type as keyof typeof t.interviewType], i.stage, i.interviewer_name].filter(Boolean).join(" · ")}
              </p>
              {i.meeting_url && new Date(i.scheduled_at).getTime() >= now ? (
                <a href={i.meeting_url} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline">
                  <VideoIcon className="size-4" aria-hidden />
                  {t.interviews.join}
                </a>
              ) : null}
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );

  return (
    <>
      <PageHeader
        title={t.interviews.title}
        description={t.interviews.subtitle}
        actions={
          jobs.length > 0 ? (
            <InterviewDialog
              jobs={jobs}
              trigger={
                <Button size="lg">
                  <PlusIcon aria-hidden />
                  {t.interviews.new}
                </Button>
              }
            />
          ) : null
        }
      />
      {interviews.length === 0 ? (
        <EmptyState icon={CalendarClockIcon} title={t.interviews.empty} description={t.interviews.emptyBody} />
      ) : (
        <div className="grid gap-8">
          {upcoming.length ? timeline(upcoming, t.interviews.upcoming) : null}
          {past.length ? timeline(past, t.interviews.past) : null}
        </div>
      )}
    </>
  );
}
