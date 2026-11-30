"use client";

import { RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/forms/field";
import { FormDialog } from "@/components/forms/form-dialog";
import { useI18n } from "@/lib/i18n/client";
import { JOB_STATUSES, type JobStatus } from "@/lib/domain/status";
import { changeStatusAction } from "@/app/(app)/jobs/actions";

export function StatusChanger({ jobId, current }: { jobId: string; current: JobStatus }) {
  const { t } = useI18n();
  return (
    <FormDialog
      title={t.jobs.changeStatus}
      action={changeStatusAction}
      successMessage={t.jobs.statusChanged}
      trigger={
        <Button>
          <RefreshCwIcon aria-hidden />
          {t.jobs.changeStatus}
        </Button>
      }
    >
      {(errors) => (
        <>
          <input type="hidden" name="job_id" value={jobId} />
          <Field label={t.jobs.fields.status} name="status" errors={errors} required>
            {(p) => (
              <NativeSelect {...p} defaultValue={current}>
                {JOB_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t.status[s]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label={t.jobs.statusNote} name="note" errors={errors}>
            {(p) => <Textarea {...p} rows={3} dir="auto" />}
          </Field>
        </>
      )}
    </FormDialog>
  );
}
