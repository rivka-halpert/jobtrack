"use client";

import type { ReactElement } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/forms/field";
import { FormDialog } from "@/components/forms/form-dialog";
import { useI18n } from "@/lib/i18n/client";
import { saveContactAction } from "@/app/(app)/companies/actions";

export interface ContactValues {
  id: string;
  full_name: string;
  position: string | null;
  company_id: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  notes: string | null;
}

export function ContactDialog({
  contact,
  companies,
  defaultCompanyId,
  assignJobId,
  trigger,
}: {
  contact?: ContactValues;
  companies: { id: string; name: string }[];
  defaultCompanyId?: string;
  assignJobId?: string;
  trigger: ReactElement;
}) {
  const { t } = useI18n();
  const f = t.contacts.fields;
  return (
    <FormDialog
      title={contact ? t.contacts.editTitle : t.contacts.new}
      trigger={trigger}
      action={saveContactAction}
      successMessage={contact ? t.common.savedToast : t.common.createdToast}
    >
      {(errors) => (
        <>
          {contact ? <input type="hidden" name="id" value={contact.id} /> : null}
          {assignJobId ? <input type="hidden" name="assign_job_id" value={assignJobId} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={f.fullName} name="full_name" errors={errors} required>
              {(p) => <Input {...p} defaultValue={contact?.full_name} dir="auto" autoFocus />}
            </Field>
            <Field label={f.position} name="position" errors={errors}>
              {(p) => <Input {...p} defaultValue={contact?.position ?? ""} dir="auto" />}
            </Field>
          </div>
          <Field label={f.company} name="company_id" errors={errors}>
            {(p) => (
              <NativeSelect {...p} defaultValue={contact?.company_id ?? defaultCompanyId ?? ""}>
                <option value="">{t.contacts.noCompany}</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={f.email} name="email" errors={errors}>
              {(p) => <Input {...p} type="email" defaultValue={contact?.email ?? ""} />}
            </Field>
            <Field label={f.phone} name="phone" errors={errors}>
              {(p) => <Input {...p} type="tel" defaultValue={contact?.phone ?? ""} />}
            </Field>
          </div>
          <Field label={f.linkedin} name="linkedin_url" errors={errors}>
            {(p) => <Input {...p} type="url" defaultValue={contact?.linkedin_url ?? ""} placeholder="https://www.linkedin.com/in/…" />}
          </Field>
          <Field label={f.notes} name="notes" errors={errors}>
            {(p) => <Textarea {...p} defaultValue={contact?.notes ?? ""} rows={3} dir="auto" />}
          </Field>
        </>
      )}
    </FormDialog>
  );
}
