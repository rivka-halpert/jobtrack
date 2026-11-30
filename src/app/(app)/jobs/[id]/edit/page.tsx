import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { JobForm } from "@/components/jobs/job-form";
import { getI18n } from "@/lib/i18n/server";
import { getJob } from "@/lib/data/jobs";
import { listCompanyOptions } from "@/lib/data/companies";
import { listContactOptions } from "@/lib/data/contacts";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.jobs.editTitle };
}

export default async function EditJobPage({ params }: PageProps<"/jobs/[id]/edit">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { t } = await getI18n();
  const [job, companies, contacts] = await Promise.all([getJob(id), listCompanyOptions(), listContactOptions()]);
  if (!job) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.jobs.editTitle} description={`${job.title} — ${job.company?.name ?? ""}`} />
      <JobForm
        companies={companies}
        contacts={contacts}
        cvs={[]}
        initial={{
          ...job,
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          contact_ids: job.job_contacts.flatMap((jc) => (jc.contact ? [jc.contact.id] : [])),
        }}
      />
    </div>
  );
}
