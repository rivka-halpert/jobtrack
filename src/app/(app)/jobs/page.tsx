import type { Metadata } from "next";
import Link from "next/link";
import { BriefcaseBusinessIcon, PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { JobsToolbar } from "@/components/jobs/jobs-toolbar";
import { JobsCards, JobsTable } from "@/components/jobs/jobs-list";
import { JobsKanban } from "@/components/jobs/jobs-kanban";
import { getI18n } from "@/lib/i18n/server";
import { interpolate } from "@/lib/i18n/config";
import { listJobs } from "@/lib/data/jobs";
import { listCompanyOptions } from "@/lib/data/companies";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.jobs.title };
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const view = str(sp.view) ?? "table";
  const params = {
    q: str(sp.q),
    status: str(sp.status),
    group: str(sp.group),
    source: str(sp.source),
    companyId: str(sp.company),
    sort: str(sp.sort),
    page: Number(str(sp.page) ?? 1) || 1,
    all: view === "kanban",
  };
  const [result, companies] = await Promise.all([listJobs(params), listCompanyOptions()]);
  const filtered = Boolean(params.q || params.status || params.group || params.source || params.companyId);

  return (
    <>
      <PageHeader
        title={t.jobs.title}
        description={interpolate(t.jobs.count, { count: result.total })}
        actions={
          <Link href="/jobs/new" className={buttonVariants({ size: "lg" })}>
            <PlusIcon aria-hidden />
            {t.jobs.new}
          </Link>
        }
      />
      <JobsToolbar companies={companies} />
      {result.rows.length === 0 ? (
        <EmptyState
          icon={BriefcaseBusinessIcon}
          title={filtered ? t.common.noResults : t.jobs.empty}
          description={filtered ? undefined : t.jobs.emptyBody}
          action={
            filtered ? null : (
              <Link href="/jobs/new" className={buttonVariants()}>
                <PlusIcon aria-hidden />
                {t.jobs.new}
              </Link>
            )
          }
        />
      ) : view === "kanban" ? (
        <JobsKanban jobs={result.rows} />
      ) : (
        <>
          {view === "cards" ? <JobsCards jobs={result.rows} /> : <JobsTable jobs={result.rows} />}
          <Pagination page={result.page} pageCount={result.pageCount} />
        </>
      )}
    </>
  );
}
