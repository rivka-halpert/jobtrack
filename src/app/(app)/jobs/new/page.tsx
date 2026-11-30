import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { NewJobTabs } from "@/components/jobs/new-job-tabs";
import { getI18n } from "@/lib/i18n/server";
import { listCompanyOptions } from "@/lib/data/companies";
import { listContactOptions } from "@/lib/data/contacts";
import { listCvOptions } from "@/lib/data/cvs";
import { requireUserOrRedirect } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAiConfigured } from "@/lib/ai";
import { getAiPreferences } from "@/lib/ai/choice";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.jobs.newTitle };
}

export default async function NewJobPage({ searchParams }: PageProps<"/jobs/new">) {
  const user = await requireUserOrRedirect();
  const { t } = await getI18n();
  const sp = await searchParams;
  const aiPrefs = await getAiPreferences(await createClient(), user.id);
  const companyId = typeof sp.company === "string" ? sp.company : undefined;
  const [companies, contacts, cvs] = await Promise.all([listCompanyOptions(), listContactOptions(), listCvOptions()]);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.jobs.newTitle} />
      <NewJobTabs
        companies={companies}
        contacts={contacts}
        cvs={cvs}
        defaultCompanyId={companies.some((c) => c.id === companyId) ? companyId : undefined}
        ai={{ available: isAiConfigured(), defaultOn: aiPrefs.enabled }}
      />
    </div>
  );
}
