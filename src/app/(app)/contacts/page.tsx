import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLinkIcon, MailIcon, PencilIcon, PhoneIcon, PlusIcon, UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { ConfirmDelete } from "@/components/confirm-delete";
import { ContactDialog } from "@/components/contacts/contact-dialog";
import { Ltr } from "@/components/ltr";
import { getI18n } from "@/lib/i18n/server";
import { listContacts } from "@/lib/data/contacts";
import { listCompanyOptions } from "@/lib/data/companies";
import { deleteContactAction } from "../companies/actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.contacts.title };
}

export default async function ContactsPage({ searchParams }: PageProps<"/contacts">) {
  const { t } = await getI18n();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const [contacts, companies] = await Promise.all([listContacts({ q }), listCompanyOptions()]);

  return (
    <>
      <PageHeader
        title={t.contacts.title}
        description={t.contacts.subtitle}
        actions={
          <ContactDialog
            companies={companies}
            trigger={
              <Button size="lg">
                <PlusIcon aria-hidden />
                {t.contacts.new}
              </Button>
            }
          />
        }
      />
      <SearchInput className="mb-4 max-w-sm" />
      {contacts.length === 0 ? (
        <EmptyState icon={UsersIcon} title={q ? t.common.noResults : t.contacts.empty} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {contacts.map((c) => (
            <li key={c.id}>
              <Card className="h-full gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold" dir="auto">
                      {c.full_name}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {[c.position, c.company?.name].filter(Boolean).join(" · ") || t.contacts.noCompany}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    <ContactDialog
                      contact={c}
                      companies={companies}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={t.common.edit}>
                          <PencilIcon aria-hidden />
                        </Button>
                      }
                    />
                    <ConfirmDelete action={deleteContactAction.bind(null, c.id)} title={t.contacts.deleteTitle} size="icon-sm" />
                  </div>
                </div>
                <div className="flex flex-col gap-1 text-sm">
                  {c.email ? (
                    <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
                      <MailIcon className="size-3.5 shrink-0" aria-hidden />
                      <Ltr className="truncate">{c.email}</Ltr>
                    </a>
                  ) : null}
                  {c.phone ? (
                    <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
                      <PhoneIcon className="size-3.5 shrink-0" aria-hidden />
                      <Ltr>{c.phone}</Ltr>
                    </a>
                  ) : null}
                  {c.linkedin_url ? (
                    <a
                      href={c.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
                      LinkedIn
                    </a>
                  ) : null}
                  {c.company ? (
                    <Link href={`/companies/${c.company.id}`} className="text-xs text-primary hover:underline">
                      {c.company.name}
                    </Link>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
