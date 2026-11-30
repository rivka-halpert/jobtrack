import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, MailIcon, PencilIcon, PhoneIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { CompanyDialog } from "@/components/companies/company-dialog";
import { ContactDialog } from "@/components/contacts/contact-dialog";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Ltr } from "@/components/ltr";
import { getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/i18n/format";
import { getCompany, listCompanyOptions } from "@/lib/data/companies";
import { deleteCompanyAction, deleteContactAction } from "../actions";

export async function generateMetadata({ params }: PageProps<"/companies/[id]">): Promise<Metadata> {
  const { id } = await params;
  const company = await getCompany(id).catch(() => null);
  return { title: company?.name ?? "" };
}

export default async function CompanyPage({ params }: PageProps<"/companies/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { t, locale } = await getI18n();
  const [company, companyOptions] = await Promise.all([getCompany(id), listCompanyOptions()]);
  if (!company) notFound();
  const f = t.companies.fields;

  const details: { label: string; value: React.ReactNode }[] = [
    { label: f.industry, value: company.industry },
    {
      label: f.website,
      value: company.website ? (
        <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          <Ltr>{company.website.replace(/^https?:\/\//, "")}</Ltr>
        </a>
      ) : null,
    },
    { label: f.phone, value: company.phone ? <Ltr>{company.phone}</Ltr> : null },
    { label: f.email, value: company.email ? <Ltr>{company.email}</Ltr> : null },
    { label: f.address, value: company.address },
  ].filter((d) => d.value);

  return (
    <>
      <Link href="/companies" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowRightIcon className="size-4 ltr:rotate-180" aria-hidden />
        {t.companies.title}
      </Link>
      <PageHeader
        title={company.name}
        actions={
          <>
            <CompanyDialog
              company={company}
              trigger={
                <Button variant="outline">
                  <PencilIcon aria-hidden />
                  {t.common.edit}
                </Button>
              }
            />
            <ConfirmDelete
              action={deleteCompanyAction.bind(null, company.id)}
              title={t.companies.deleteTitle}
              description={t.companies.deleteBody}
              redirectTo="/companies"
              errorMessages={{ company_has_jobs: t.companies.hasJobs }}
              size="default"
            />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>{t.common.details}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            {details.length === 0 && !company.notes ? <p className="text-muted-foreground">—</p> : null}
            <dl className="grid gap-3">
              {details.map((d) => (
                <div key={d.label} className="grid gap-0.5">
                  <dt className="text-xs text-muted-foreground">{d.label}</dt>
                  <dd className="break-words">{d.value}</dd>
                </div>
              ))}
            </dl>
            {company.notes ? (
              <div className="grid gap-0.5">
                <p className="text-xs text-muted-foreground">{f.notes}</p>
                <p className="whitespace-pre-wrap" dir="auto">
                  {company.notes}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t.companies.jobsSection}</CardTitle>
              <Link href={`/jobs/new?company=${company.id}`} className="text-sm text-primary hover:underline">
                + {t.jobs.new}
              </Link>
            </CardHeader>
            <CardContent>
              {company.jobs.length === 0 ? (
                <EmptyState compact title={t.jobs.empty} />
              ) : (
                <ul className="divide-y">
                  {company.jobs.map((j) => (
                    <li key={j.id} className="flex items-center justify-between gap-3 py-2.5">
                      <Link href={`/jobs/${j.id}`} className="min-w-0 truncate font-medium hover:underline" dir="auto">
                        {j.title}
                      </Link>
                      <div className="flex shrink-0 items-center gap-3">
                        {j.applied_at ? (
                          <span className="hidden text-xs text-muted-foreground sm:inline">{formatDate(j.applied_at, locale)}</span>
                        ) : null}
                        <StatusBadge status={j.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t.companies.contactsSection}</CardTitle>
              <ContactDialog
                companies={companyOptions}
                defaultCompanyId={company.id}
                trigger={
                  <Button variant="ghost" size="sm">
                    <PlusIcon aria-hidden />
                    {t.contacts.new}
                  </Button>
                }
              />
            </CardHeader>
            <CardContent>
              {company.contacts.length === 0 ? (
                <EmptyState compact title={t.contacts.empty} />
              ) : (
                <ul className="divide-y">
                  {company.contacts.map((c) => (
                    <li key={c.id} className="flex items-start justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="font-medium" dir="auto">
                          {c.full_name}
                        </p>
                        {c.position ? <p className="text-xs text-muted-foreground">{c.position}</p> : null}
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {c.email ? (
                            <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-foreground">
                              <MailIcon className="size-3.5" aria-hidden />
                              <Ltr>{c.email}</Ltr>
                            </a>
                          ) : null}
                          {c.phone ? (
                            <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 hover:text-foreground">
                              <PhoneIcon className="size-3.5" aria-hidden />
                              <Ltr>{c.phone}</Ltr>
                            </a>
                          ) : null}
                        </div>
                      </div>
                      <ConfirmDelete action={deleteContactAction.bind(null, c.id)} title={t.contacts.deleteTitle} size="icon-sm" />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
