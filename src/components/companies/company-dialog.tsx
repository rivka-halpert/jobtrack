"use client";

import type { ReactElement } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/forms/field";
import { FormDialog } from "@/components/forms/form-dialog";
import { useI18n } from "@/lib/i18n/client";
import { saveCompanyAction } from "@/app/(app)/companies/actions";

export interface CompanyValues {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export function CompanyDialog({
  company,
  trigger,
  onSaved,
}: {
  company?: CompanyValues;
  trigger: ReactElement;
  onSaved?: (id: string) => void;
}) {
  const { t } = useI18n();
  const f = t.companies.fields;
  return (
    <FormDialog
      title={company ? t.companies.editTitle : t.companies.new}
      trigger={trigger}
      action={saveCompanyAction}
      successMessage={company ? t.common.savedToast : t.common.createdToast}
      errorMessages={{ company_duplicate: t.companies.duplicate }}
      onSuccess={(d) => onSaved?.(d.id)}
    >
      {(errors) => (
        <>
          {company ? <input type="hidden" name="id" value={company.id} /> : null}
          <Field label={f.name} name="name" errors={errors} required>
            {(p) => <Input {...p} defaultValue={company?.name} dir="auto" autoFocus />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={f.website} name="website" errors={errors}>
              {(p) => <Input {...p} type="url" defaultValue={company?.website ?? ""} placeholder="https://" />}
            </Field>
            <Field label={f.industry} name="industry" errors={errors}>
              {(p) => <Input {...p} defaultValue={company?.industry ?? ""} dir="auto" />}
            </Field>
            <Field label={f.phone} name="phone" errors={errors}>
              {(p) => <Input {...p} type="tel" defaultValue={company?.phone ?? ""} />}
            </Field>
            <Field label={f.email} name="email" errors={errors}>
              {(p) => <Input {...p} type="email" defaultValue={company?.email ?? ""} />}
            </Field>
          </div>
          <Field label={f.address} name="address" errors={errors}>
            {(p) => <Input {...p} defaultValue={company?.address ?? ""} dir="auto" />}
          </Field>
          <Field label={f.notes} name="notes" errors={errors}>
            {(p) => <Textarea {...p} defaultValue={company?.notes ?? ""} rows={3} dir="auto" />}
          </Field>
        </>
      )}
    </FormDialog>
  );
}
