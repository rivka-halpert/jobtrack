"use client";

import type { ReactElement } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/forms/field";
import { FormDialog } from "@/components/forms/form-dialog";
import { TzOffsetInput } from "@/components/forms/tz-offset-input";
import { useI18n } from "@/lib/i18n/client";
import { isoToLocalInput } from "@/lib/datetime";
import { saveCustomReminderAction, saveTaskAction } from "@/app/(app)/followups/actions";

interface JobOption {
  id: string;
  label: string;
}

function JobSelect({ jobs, jobId, errors }: { jobs?: JobOption[]; jobId?: string; errors?: Record<string, string[]> }) {
  const { t } = useI18n();
  if (jobId) return <input type="hidden" name="job_id" value={jobId} />;
  if (!jobs?.length) return null;
  return (
    <Field label={t.followups.fields.job} name="job_id" errors={errors}>
      {(p) => (
        <NativeSelect {...p} defaultValue="">
          <option value="">{t.common.none}</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.label}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}

export function TaskDialog({
  trigger,
  jobId,
  jobs,
  task,
}: {
  trigger: ReactElement;
  jobId?: string;
  jobs?: JobOption[];
  task?: { id: string; title: string; description: string | null; due_at: string | null; job_id: string | null };
}) {
  const { t } = useI18n();
  const f = t.followups.fields;
  return (
    <FormDialog title={t.followups.newTask} trigger={trigger} action={saveTaskAction} successMessage={t.common.createdToast}>
      {(errors) => (
        <>
          {task ? <input type="hidden" name="id" value={task.id} /> : null}
          <TzOffsetInput />
          <Field label={f.title} name="title" errors={errors} required>
            {(p) => <Input {...p} defaultValue={task?.title} dir="auto" autoFocus />}
          </Field>
          <Field label={f.dueAt} name="due_at" errors={errors}>
            {(p) => <Input {...p} type="datetime-local" defaultValue={isoToLocalInput(task?.due_at)} />}
          </Field>
          <JobSelect jobs={jobs} jobId={jobId ?? task?.job_id ?? undefined} errors={errors} />
          <Field label={f.description} name="description" errors={errors}>
            {(p) => <Textarea {...p} rows={3} defaultValue={task?.description ?? ""} dir="auto" />}
          </Field>
        </>
      )}
    </FormDialog>
  );
}

export function ReminderDialog({ trigger, jobId, jobs }: { trigger: ReactElement; jobId?: string; jobs?: JobOption[] }) {
  const { t } = useI18n();
  const f = t.followups.fields;
  return (
    <FormDialog title={t.followups.newReminder} trigger={trigger} action={saveCustomReminderAction} successMessage={t.common.createdToast}>
      {(errors) => (
        <>
          <TzOffsetInput />
          <Field label={f.title} name="title" errors={errors} required>
            {(p) => <Input {...p} dir="auto" autoFocus />}
          </Field>
          <Field label={f.dueAt} name="due_at" errors={errors} required>
            {(p) => <Input {...p} type="datetime-local" />}
          </Field>
          <JobSelect jobs={jobs} jobId={jobId} errors={errors} />
          <Field label={f.message} name="message" errors={errors}>
            {(p) => <Textarea {...p} rows={3} dir="auto" />}
          </Field>
        </>
      )}
    </FormDialog>
  );
}
