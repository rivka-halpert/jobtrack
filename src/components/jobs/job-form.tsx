"use client";

import { ActionForm } from "@/components/forms/action-form";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TriangleAlertIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { JOB_STATUSES } from "@/lib/domain/status";
import { JOB_SOURCES, SALARY_PERIODS, WORK_ARRANGEMENTS } from "@/lib/validation/entities";
import { saveJobAction } from "@/app/(app)/jobs/actions";

export interface JobFormValues {
  id?: string;
  title?: string | null;
  company_id?: string | null;
  new_company_name?: string | null;
  description?: string | null;
  requirements?: string | null;
  location?: string | null;
  work_arrangement?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  salary_period?: string | null;
  source?: string | null;
  source_detail?: string | null;
  url?: string | null;
  category?: string | null;
  published_at?: string | null;
  applied_at?: string | null;
  status?: string | null;
  notes?: string | null;
  contact_ids?: string[];
}

interface DuplicateInfo {
  id: string;
  title: string;
  company: string;
  reason: "url" | "title_company";
  status: string;
}

interface JobFormProps {
  initial?: JobFormValues;
  companies: { id: string; name: string }[];
  contacts: { id: string; full_name: string; company_id: string | null; company: { name: string } | null }[];
  cvs: { id: string; name: string; language: string; is_default: boolean }[];
  /** Shown above the form after automatic extraction. */
  banner?: React.ReactNode;
}

const NEW = "__new__";

export function JobForm({ initial, companies, contacts, cvs, banner }: JobFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const f = t.jobs.fields;
  const editing = Boolean(initial?.id);
  const [state, formAction, isPending] = useActionState(saveJobAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const ignoreRef = useRef<HTMLInputElement>(null);
  const handled = useRef<unknown>(null);

  const initialCompany =
    initial?.company_id ?? (initial?.new_company_name || companies.length === 0 ? NEW : "");
  const [companyChoice, setCompanyChoice] = useState<string>(initialCompany);

  // Fallback timer for the post-save navigation; cleared when the form unmounts (navigation succeeded).
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
  }, []);

  useEffect(() => {
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.ok) {
      toast.success(editing ? t.common.savedToast : t.common.createdToast);
      const target = `/jobs/${state.data.id}`;
      router.push(target);
      // Client-side navigation fetches the next page in the background; on some networks
      // (e.g. content filters) that request can stall indefinitely. Fall back to a full load.
      redirectTimer.current = setTimeout(() => {
        // Intentional hard-navigation fallback (router.push above is the primary path).
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (window.location.pathname !== target) window.location.assign(target);
      }, 4000);
    }
  }, [state, editing, router, t]);

  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const duplicates = state && !state.ok && state.error === "duplicate" ? (state.details as DuplicateInfo[]) : null;
  const formError =
    state && !state.ok && state.error !== "validation" && state.error !== "duplicate"
      ? translateActionError(t, state.error)
      : null;

  const saveAnyway = () => {
    if (ignoreRef.current) ignoreRef.current.value = "true";
    formRef.current?.requestSubmit();
  };

  const defaultCv = cvs.find((c) => c.is_default)?.id ?? "";

  return (
    <ActionForm ref={formRef} action={formAction} pending={isPending} className="grid gap-6" noValidate>
      {banner}
      {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input ref={ignoreRef} type="hidden" name="ignore_duplicates" defaultValue="false" />
      <FormAlert message={formError ?? (errors ? t.common.errorValidation : null)} />
      {state?.ok ? <FormAlert variant="success" message={t.jobs.savedRedirecting} /> : null}

      {duplicates ? (
        <div role="alert" className="grid gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          <p className="flex items-center gap-2 font-semibold">
            <TriangleAlertIcon className="size-4" aria-hidden />
            {t.jobs.duplicateTitle}
          </p>
          <p>{t.jobs.duplicateBody}</p>
          <ul className="grid gap-1">
            {duplicates.map((d) => (
              <li key={d.id}>
                <Link href={`/jobs/${d.id}`} className="font-medium underline" target="_blank">
                  {d.title} — {d.company}
                </Link>{" "}
                <span className="text-xs">
                  ({d.reason === "url" ? t.jobs.duplicateReasonUrl : t.jobs.duplicateReasonTitle})
                </span>
              </li>
            ))}
          </ul>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={saveAnyway}>
              {t.jobs.duplicateSaveAnyway}
            </Button>
          </div>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t.common.details}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={f.title} name="title" errors={errors} required>
              {(p) => <Input {...p} defaultValue={initial?.title ?? ""} dir="auto" />}
            </Field>
            <div className="grid gap-2">
              <Field label={f.company} name="company_id" errors={errors} required>
                {(p) => (
                  <NativeSelect
                    {...p}
                    name={companyChoice === NEW ? undefined : "company_id"}
                    value={companyChoice}
                    onChange={(e) => setCompanyChoice(e.target.value)}
                  >
                    <option value="" disabled>
                      {t.common.selectPlaceholder}
                    </option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value={NEW}>{t.jobs.newCompanyOption}</option>
                  </NativeSelect>
                )}
              </Field>
              {companyChoice === NEW ? (
                <Field label={t.jobs.newCompanyName} name="new_company_name" errors={errors} required>
                  {(p) => <Input {...p} defaultValue={initial?.new_company_name ?? ""} dir="auto" />}
                </Field>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={f.status} name="status" errors={errors}>
              {(p) => (
                <NativeSelect {...p} defaultValue={initial?.status ?? "saved"}>
                  {JOB_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {t.status[s]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field label={f.appliedAt} name="applied_at" errors={errors}>
              {(p) => <Input {...p} type="date" defaultValue={initial?.applied_at ?? ""} />}
            </Field>
            <Field label={f.source} name="source" errors={errors}>
              {(p) => (
                <NativeSelect {...p} defaultValue={initial?.source ?? "linkedin"}>
                  {JOB_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {t.source[s]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field label={f.sourceDetail} name="source_detail" errors={errors}>
              {(p) => <Input {...p} defaultValue={initial?.source_detail ?? ""} dir="auto" />}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={f.location} name="location" errors={errors}>
              {(p) => <Input {...p} defaultValue={initial?.location ?? ""} dir="auto" />}
            </Field>
            <Field label={f.workArrangement} name="work_arrangement" errors={errors}>
              {(p) => (
                <NativeSelect {...p} defaultValue={initial?.work_arrangement ?? ""}>
                  <option value="">—</option>
                  {WORK_ARRANGEMENTS.map((w) => (
                    <option key={w} value={w}>
                      {t.workArrangement[w]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field label={f.category} name="category" errors={errors}>
              {(p) => <Input {...p} defaultValue={initial?.category ?? ""} dir="auto" />}
            </Field>
            <Field label={f.publishedAt} name="published_at" errors={errors}>
              {(p) => <Input {...p} type="date" defaultValue={initial?.published_at ?? ""} />}
            </Field>
          </div>

          <Field label={f.url} name="url" errors={errors}>
            {(p) => <Input {...p} type="url" defaultValue={initial?.url ?? ""} placeholder="https://" />}
          </Field>

          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-medium">
              {f.salary} <span className="font-normal text-muted-foreground">({t.common.optional})</span>
            </legend>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Field label={f.salaryMin} name="salary_min" errors={errors}>
                {(p) => <Input {...p} inputMode="numeric" defaultValue={initial?.salary_min ?? ""} dir="ltr" />}
              </Field>
              <Field label={f.salaryMax} name="salary_max" errors={errors}>
                {(p) => <Input {...p} inputMode="numeric" defaultValue={initial?.salary_max ?? ""} dir="ltr" />}
              </Field>
              <Field label={f.salaryCurrency} name="salary_currency" errors={errors}>
                {(p) => (
                  <NativeSelect {...p} defaultValue={initial?.salary_currency ?? "ILS"}>
                    {["ILS", "USD", "EUR", "GBP"].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field label={f.salaryPeriod} name="salary_period" errors={errors}>
                {(p) => (
                  <NativeSelect {...p} defaultValue={initial?.salary_period ?? "month"}>
                    {SALARY_PERIODS.map((s) => (
                      <option key={s} value={s}>
                        {t.salaryPeriod[s]}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
            </div>
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{f.description}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label={f.description} name="description" errors={errors}>
            {(p) => <Textarea {...p} defaultValue={initial?.description ?? ""} rows={8} dir="auto" className="max-h-[50dvh]" />}
          </Field>
          <Field label={f.requirements} name="requirements" errors={errors}>
            {(p) => <Textarea {...p} defaultValue={initial?.requirements ?? ""} rows={5} dir="auto" className="max-h-[40dvh]" />}
          </Field>
          <Field label={f.notes} name="notes" errors={errors}>
            {(p) => <Textarea {...p} defaultValue={initial?.notes ?? ""} rows={3} dir="auto" />}
          </Field>
        </CardContent>
      </Card>

      {contacts.length > 0 || (!editing && cvs.length > 0) ? (
        <Card>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {contacts.length > 0 ? (
              <fieldset className="grid gap-2">
                <legend className="mb-1.5 text-sm font-medium">{f.contacts}</legend>
                <input type="hidden" name="contacts_submitted" value="1" />
                <div className="grid max-h-48 gap-1 overflow-y-auto rounded-lg border p-2">
                  {contacts.map((c) => (
                    <label key={c.id} className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-muted">
                      <input
                        type="checkbox"
                        name="contact_ids[]"
                        value={c.id}
                        defaultChecked={initial?.contact_ids?.includes(c.id)}
                        className="size-4 accent-primary"
                      />
                      <span dir="auto">{c.full_name}</span>
                      {c.company ? <span className="text-xs text-muted-foreground">· {c.company.name}</span> : null}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            {!editing && cvs.length > 0 ? (
              <Field label={f.cv} name="cv_version_id" errors={errors} hint={t.jobs.cvSection.attachHint}>
                {(p) => (
                  <NativeSelect {...p} defaultValue={defaultCv}>
                    <option value="">{t.common.none}</option>
                    {cvs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({t.cvLanguage[c.language as "he" | "en"]})
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/90 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          {t.common.cancel}
        </Button>
        <SubmitButton pendingLabel={t.common.saving} className="min-w-28">
          {t.common.save}
        </SubmitButton>
      </div>
    </ActionForm>
  );
}
