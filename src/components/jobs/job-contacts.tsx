"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { MailIcon, PhoneIcon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { ContactDialog } from "@/components/contacts/contact-dialog";
import { Ltr } from "@/components/ltr";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { assignContactAction, unassignContactAction } from "@/app/(app)/jobs/actions";

interface Contact {
  id: string;
  full_name: string;
  position: string | null;
  email: string | null;
  phone: string | null;
}

export function JobContacts({
  jobId,
  companyId,
  assigned,
  allContacts,
  companies,
}: {
  jobId: string;
  companyId: string;
  assigned: Contact[];
  allContacts: { id: string; full_name: string; company_id: string | null }[];
  companies: { id: string; name: string }[];
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState("");
  const [pending, startTransition] = useTransition();
  const assignedIds = new Set(assigned.map((c) => c.id));
  const available = allContacts
    .filter((c) => !assignedIds.has(c.id))
    .sort((a, b) => Number(b.company_id === companyId) - Number(a.company_id === companyId));

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(translateActionError(t, res.error ?? "unknown"));
    });

  return (
    <div className="grid gap-3">
      {assigned.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.jobs.contactsSection.none}</p>
      ) : (
        <ul className="grid gap-2">
          {assigned.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-2 rounded-lg border p-2.5">
              <div className="min-w-0 text-sm">
                <p className="font-medium" dir="auto">
                  {c.full_name}
                </p>
                {c.position ? <p className="text-xs text-muted-foreground">{c.position}</p> : null}
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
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
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${t.jobs.contactsSection.remove}: ${c.full_name}`}
                disabled={pending}
                onClick={() => run(() => unassignContactAction(jobId, c.id))}
              >
                <XIcon aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        {available.length > 0 ? (
          <>
            <NativeSelect aria-label={t.jobs.contactsSection.assign} value={selected} onChange={(e) => setSelected(e.target.value)} className="flex-1">
              <option value="">{t.common.selectPlaceholder}</option>
              {available.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
            </NativeSelect>
            <Button
              variant="outline"
              disabled={!selected || pending}
              onClick={() =>
                run(async () => {
                  const r = await assignContactAction(jobId, selected);
                  if (r.ok) setSelected("");
                  return r;
                })
              }
            >
              {t.jobs.contactsSection.assign}
            </Button>
          </>
        ) : null}
        <ContactDialog
          companies={companies}
          defaultCompanyId={companyId}
          assignJobId={jobId}
          trigger={
            <Button variant="ghost">
              <PlusIcon aria-hidden />
              {t.contacts.new}
            </Button>
          }
        />
      </div>
    </div>
  );
}
