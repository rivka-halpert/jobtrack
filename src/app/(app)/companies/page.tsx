import type { Metadata } from "next";
import Link from "next/link";
import { Building2Icon, GlobeIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { CompanyDialog } from "@/components/companies/company-dialog";
import { getI18n } from "@/lib/i18n/server";
import { interpolate } from "@/lib/i18n/config";
import { listCompanies } from "@/lib/data/companies";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.companies.title };
}

export default async function CompaniesPage({ searchParams }: PageProps<"/companies">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const companies = await listCompanies(q);

  const newButton = (
    <Button size="lg">
      <PlusIcon aria-hidden />
      {t.companies.new}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t.companies.title}
        description={t.companies.subtitle}
        actions={<CompanyDialog trigger={newButton} />}
      />
      <SearchInput className="mb-4 max-w-sm" />
      {companies.length === 0 ? (
        <EmptyState
          icon={Building2Icon}
          title={q ? t.common.noResults : t.companies.empty}
          description={q ? undefined : t.companies.emptyBody}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {companies.map((c) => (
            <li key={c.id}>
              <Card className="relative h-full gap-2 p-4 transition-shadow hover:shadow-md">
                <Link
                  href={`/companies/${c.id}`}
                  className="text-base font-semibold after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                >
                  {c.name}
                </Link>
                {c.industry ? <p className="text-sm text-muted-foreground">{c.industry}</p> : null}
                {c.website ? (
                  <p className="flex items-center gap-1 truncate text-xs text-muted-foreground" dir="ltr">
                    <GlobeIcon className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{c.website.replace(/^https?:\/\//, "")}</span>
                  </p>
                ) : null}
                <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                  <span>{interpolate(t.companies.jobsCount, { count: c.jobsCount })}</span>
                  <span aria-hidden>·</span>
                  <span>{interpolate(t.companies.contactsCount, { count: c.contactsCount })}</span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
