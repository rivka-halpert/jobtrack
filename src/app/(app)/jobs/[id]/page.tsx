import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, ExternalLinkIcon, PencilIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { ConfirmDelete } from "@/components/confirm-delete";
import { StatusBadge } from "@/components/jobs/status-badge";
import { StatusChanger } from "@/components/jobs/status-changer";
import { StatusHistory } from "@/components/jobs/status-history";
import { JobCvSection } from "@/components/jobs/job-cv-section";
import { JobContacts } from "@/components/jobs/job-contacts";
import { JobInterviews } from "@/components/interviews/job-interviews";
import { JobFollowups } from "@/components/followups/job-followups";
import { salaryLabel } from "@/lib/jobs/salary";
import { Ltr } from "@/components/ltr";
import { getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { interpolate } from "@/lib/i18n/config";
import { getJob } from "@/lib/data/jobs";
import { listCompanyOptions } from "@/lib/data/companies";
import { listContactOptions } from "@/lib/data/contacts";
import { listCvOptions } from "@/lib/data/cvs";
import { listInterviewsForJob } from "@/lib/data/interviews";
import { listJobReminders, listJobTasks } from "@/lib/data/reminders";
import { daysSince } from "@/lib/domain/followups";
import { deleteJobAction } from "../actions";
import { requireUserOrRedirect } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAiConfigured } from "@/lib/ai";
import { getAiPreferences } from "@/lib/ai/choice";
import { cn } from "@/lib/utils";

const TABS = ["overview", "interviews", "cv", "followups", "history"] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">): Promise<Metadata> {
  const { id } = await params;
  const job = /^[0-9a-f-]{36}$/i.test(id) ? await getJob(id).catch(() => null) : null;
  return { title: job?.title ?? "" };
}

export default async function JobPage({ params, searchParams }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "overview";
  const { t, locale } = await getI18n();

  const job = await getJob(id);
  if (!job) notFound();
  const user = await requireUserOrRedirect();
  const aiPrefs = tab === "followups" ? await getAiPreferences(await createClient(), user.id) : { enabled: true, tier: "quality" };
  const f = t.jobs.fields;

  const [companies, contacts, cvs, interviews, reminders, tasks] = await Promise.all([
    tab === "overview" ? listCompanyOptions() : Promise.resolve([]),
    tab === "overview" ? listContactOptions() : Promise.resolve([]),
    tab === "cv" ? listCvOptions() : Promise.resolve([]),
    listInterviewsForJob(id),
    tab === "followups" ? listJobReminders(id) : Promise.resolve([]),
    tab === "followups" ? listJobTasks(id) : Promise.resolve([]),
  ]);

  const salary = salaryLabel(job, locale);
  const facts: { label: string; value: React.ReactNode }[] = [
    { label: f.appliedAt, value: job.applied_at ? formatDate(job.applied_at, locale) : null },
    { label: f.location, value: job.location },
    { label: f.workArrangement, value: job.work_arrangement ? t.workArrangement[job.work_arrangement] : null },
    { label: f.salary, value: salary ? <bdi>{`${salary} ${t.salaryPeriod[job.salary_period as "month"]}`}</bdi> : null },
    { label: f.source, value: [t.source[job.source as keyof typeof t.source], job.source_detail].filter(Boolean).join(" · ") },
    { label: f.category, value: job.category },
    { label: f.publishedAt, value: job.published_at ? formatDate(job.published_at, locale) : null },
  ].filter((x) => x.value);

  const tabLabel: Record<Tab, string> = {
    overview: t.jobs.tabs.overview,
    interviews: `${t.jobs.tabs.interviews}${interviews.length ? ` (${interviews.length})` : ""}`,
    cv: `${t.jobs.tabs.cv}${job.snapshots.length ? ` (${job.snapshots.length})` : ""}`,
    followups: t.jobs.tabs.followups,
    history: t.jobs.tabs.history,
  };

  return (
    <>
      <Link href="/jobs" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowRightIcon className="size-4 ltr:rotate-180" aria-hidden />
        {t.jobs.title}
      </Link>
      <PageHeader
        title={<span dir="auto">{job.title}</span>}
        actions={
          <>
            <StatusChanger jobId={job.id} current={job.status} />
            <Link href={`/jobs/${job.id}/edit`} className={buttonVariants({ variant: "outline" })}>
              <PencilIcon aria-hidden />
              {t.common.edit}
            </Link>
            <ConfirmDelete
              action={deleteJobAction.bind(null, job.id)}
              title={t.jobs.deleteTitle}
              description={t.jobs.deleteBody}
              redirectTo="/jobs"
              size="default"
            />
          </>
        }
      >
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          {job.company ? (
            <Link href={`/companies/${job.company.id}`} className="font-medium text-primary hover:underline">
              {job.company.name}
            </Link>
          ) : null}
          <StatusBadge status={job.status} />
          {job.applied_at ? (
            <span className="text-muted-foreground">
              {t.jobs.fields.appliedAt}: {formatDate(job.applied_at, locale)} ({interpolate(t.common.days, { count: daysSince(job.applied_at) ?? 0 })})
            </span>
          ) : null}
          {job.url ? (
            <a href={job.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
              <ExternalLinkIcon className="size-3.5" aria-hidden />
              {t.jobs.openOriginal}
            </a>
          ) : null}
        </div>
      </PageHeader>

      <nav aria-label={t.jobs.tabs.overview} className="-mx-4 mb-5 overflow-x-auto border-b px-4 md:mx-0 md:px-0">
        <ul className="flex gap-1">
          {TABS.map((key) => (
            <li key={key}>
              <Link
                href={key === "overview" ? `/jobs/${job.id}` : `/jobs/${job.id}?tab=${key}`}
                aria-current={tab === key ? "page" : undefined}
                scroll={false}
                className={cn(
                  "inline-flex h-10 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors",
                  tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tabLabel[key]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "overview" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="grid gap-4 lg:col-span-2">
            {job.description ? (
              <Card>
                <CardHeader>
                  <CardTitle>{f.description}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap" dir="auto">
                    {job.description}
                  </p>
                </CardContent>
              </Card>
            ) : null}
            {job.requirements ? (
              <Card>
                <CardHeader>
                  <CardTitle>{f.requirements}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap" dir="auto">
                    {job.requirements}
                  </p>
                </CardContent>
              </Card>
            ) : null}
            {job.notes ? (
              <Card>
                <CardHeader>
                  <CardTitle>{f.notes}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap" dir="auto">
                    {job.notes}
                  </p>
                </CardContent>
              </Card>
            ) : null}
            {!job.description && !job.requirements && !job.notes ? (
              <Card>
                <CardContent className="text-sm text-muted-foreground">—</CardContent>
              </Card>
            ) : null}
          </div>
          <div className="grid content-start gap-4">
            <Card>
              <CardHeader>
                <CardTitle>{t.common.details}</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-3 text-sm">
                  {facts.map((x) => (
                    <div key={x.label} className="grid gap-0.5">
                      <dt className="text-xs text-muted-foreground">{x.label}</dt>
                      <dd>{x.value}</dd>
                    </div>
                  ))}
                  {job.url ? (
                    <div className="grid gap-0.5">
                      <dt className="text-xs text-muted-foreground">{f.url}</dt>
                      <dd className="truncate">
                        <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          <Ltr>{job.url.replace(/^https?:\/\//, "")}</Ltr>
                        </a>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{f.contacts}</CardTitle>
              </CardHeader>
              <CardContent>
                <JobContacts
                  jobId={job.id}
                  companyId={job.company_id}
                  assigned={job.job_contacts.flatMap((jc) => (jc.contact ? [jc.contact] : []))}
                  allContacts={contacts}
                  companies={companies}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === "interviews" ? <JobInterviews jobId={job.id} interviews={interviews} /> : null}
      {tab === "cv" ? <JobCvSection jobId={job.id} snapshots={job.snapshots} cvs={cvs} /> : null}
      {tab === "followups" ? (
        <JobFollowups
          job={{
            id: job.id,
            title: job.title,
            status: job.status,
            applied_at: job.applied_at,
            company: job.company?.name ?? "",
            contacts: job.job_contacts.flatMap((jc) => (jc.contact ? [jc.contact] : [])),
          }}
          reminders={reminders}
          tasks={tasks}
          ai={{ available: isAiConfigured(), defaultOn: aiPrefs.enabled }}
        />
      ) : null}
      {tab === "history" ? <StatusHistory history={job.history} /> : null}
    </>
  );
}
