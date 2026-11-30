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
import { INTERVIEW_TYPES } from "@/lib/validation/entities";
import { saveInterviewAction } from "@/app/(app)/interviews/actions";

export interface InterviewValues {
  id: string;
  job_id: string;
  interview_type: string;
  stage: string | null;
  scheduled_at: string;
  duration_minutes: number | null;
  interviewer_name: string | null;
  interviewer_position: string | null;
  location: string | null;
  meeting_url: string | null;
  preparation_notes: string | null;
  feedback: string | null;
  improvement_points: string | null;
  next_steps: string | null;
}

export function InterviewDialog({
  interview,
  jobId,
  jobs,
  trigger,
}: {
  interview?: InterviewValues;
  jobId?: string;
  /** When creating from the global page: choose the job. */
  jobs?: { id: string; label: string }[];
  trigger: ReactElement;
}) {
  const { t } = useI18n();
  const f = t.interviews.fields;
  return (
    <FormDialog
      wide
      title={interview ? t.interviews.editTitle : t.interviews.new}
      trigger={trigger}
      action={saveInterviewAction}
      successMessage={interview ? t.common.savedToast : t.common.createdToast}
    >
      {(errors) => (
        <>
          {interview ? <input type="hidden" name="id" value={interview.id} /> : null}
          <TzOffsetInput />
          {jobId || interview ? (
            <input type="hidden" name="job_id" value={interview?.job_id ?? jobId} />
          ) : (
            <Field label={f.job} name="job_id" errors={errors} required>
              {(p) => (
                <NativeSelect {...p} defaultValue="">
                  <option value="" disabled>
                    {t.common.selectPlaceholder}
                  </option>
                  {(jobs ?? []).map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={f.type} name="interview_type" errors={errors} required>
              {(p) => (
                <NativeSelect {...p} defaultValue={interview?.interview_type ?? "video"}>
                  {INTERVIEW_TYPES.map((it) => (
                    <option key={it} value={it}>
                      {t.interviewType[it]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <Field label={f.scheduledAt} name="scheduled_at" errors={errors} required>
              {(p) => <Input {...p} type="datetime-local" defaultValue={isoToLocalInput(interview?.scheduled_at)} />}
            </Field>
            <Field label={f.duration} name="duration_minutes" errors={errors}>
              {(p) => <Input {...p} inputMode="numeric" defaultValue={interview?.duration_minutes ?? ""} dir="ltr" />}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={f.stage} name="stage" errors={errors}>
              {(p) => <Input {...p} defaultValue={interview?.stage ?? ""} dir="auto" />}
            </Field>
            <Field label={f.interviewer} name="interviewer_name" errors={errors}>
              {(p) => <Input {...p} defaultValue={interview?.interviewer_name ?? ""} dir="auto" />}
            </Field>
            <Field label={f.interviewerPosition} name="interviewer_position" errors={errors}>
              {(p) => <Input {...p} defaultValue={interview?.interviewer_position ?? ""} dir="auto" />}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={f.location} name="location" errors={errors}>
              {(p) => <Input {...p} defaultValue={interview?.location ?? ""} dir="auto" />}
            </Field>
            <Field label={f.meetingUrl} name="meeting_url" errors={errors}>
              {(p) => <Input {...p} type="url" defaultValue={interview?.meeting_url ?? ""} placeholder="https://" />}
            </Field>
          </div>
          <Field label={f.preparationNotes} name="preparation_notes" errors={errors}>
            {(p) => <Textarea {...p} rows={3} defaultValue={interview?.preparation_notes ?? ""} dir="auto" />}
          </Field>
          {interview ? (
            <>
              <Field label={f.feedback} name="feedback" errors={errors}>
                {(p) => <Textarea {...p} rows={3} defaultValue={interview.feedback ?? ""} dir="auto" />}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={f.improvementPoints} name="improvement_points" errors={errors}>
                  {(p) => <Textarea {...p} rows={3} defaultValue={interview.improvement_points ?? ""} dir="auto" />}
                </Field>
                <Field label={f.nextSteps} name="next_steps" errors={errors}>
                  {(p) => <Textarea {...p} rows={3} defaultValue={interview.next_steps ?? ""} dir="auto" />}
                </Field>
              </div>
            </>
          ) : null}
        </>
      )}
    </FormDialog>
  );
}
