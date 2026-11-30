"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarClockIcon, MapPinIcon, PencilIcon, PlusIcon, UploadIcon, UserIcon, VideoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDelete } from "@/components/confirm-delete";
import { FileButton } from "@/components/file-button";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError, translateFieldError } from "@/lib/i18n/errors";
import { formatBytes, formatDateTime } from "@/lib/i18n/format";
import {
  deleteInterviewAction,
  deleteInterviewDocAction,
  deleteQuestionAction,
  saveQuestionAction,
  uploadInterviewDocAction,
} from "@/app/(app)/interviews/actions";
import { InterviewDialog, type InterviewValues } from "./interview-dialog";
import type { ActionResult } from "@/lib/actions";
import { useNow } from "@/lib/use-now";

interface Props {
  interview: InterviewValues & {
    questions: { id: string; question: string; answer: string | null }[];
    documents: { id: string; file_name: string; mime_type: string; size_bytes: number }[];
  };
}

function useResultToast(state: ActionResult<unknown> | null, onOk?: () => void) {
  const { t } = useI18n();
  const router = useRouter();
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.ok) {
      onOk?.();
      router.refresh();
    } else if (state.error !== "validation") {
      toast.error(translateActionError(t, state.error));
    }
  }, [state, onOk, router, t]);
}

export function InterviewCard({ interview }: Props) {
  const { t, locale } = useI18n();
  const f = t.interviews.fields;
  const now = useNow();
  const upcoming = new Date(interview.scheduled_at).getTime() > now;

  const sections: [string, string | null][] = [
    [f.preparationNotes, interview.preparation_notes],
    [f.feedback, interview.feedback],
    [f.improvementPoints, interview.improvement_points],
    [f.nextSteps, interview.next_steps],
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <p className="flex items-center gap-2 font-semibold">
            <CalendarClockIcon className="size-4 text-primary" aria-hidden />
            <time dateTime={interview.scheduled_at}>{formatDateTime(interview.scheduled_at, locale)}</time>
            {upcoming ? (
              <span className="rounded-full bg-accent px-2 text-xs font-medium text-accent-foreground">{t.interviews.upcoming}</span>
            ) : null}
          </p>
          <p className="text-sm text-muted-foreground">
            {[t.interviewType[interview.interview_type as keyof typeof t.interviewType], interview.stage].filter(Boolean).join(" · ")}
            {interview.duration_minutes ? ` · ${interview.duration_minutes}′` : ""}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {interview.interviewer_name ? (
              <span className="inline-flex items-center gap-1">
                <UserIcon className="size-3.5" aria-hidden />
                {[interview.interviewer_name, interview.interviewer_position].filter(Boolean).join(", ")}
              </span>
            ) : null}
            {interview.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="size-3.5" aria-hidden />
                {interview.location}
              </span>
            ) : null}
            {interview.meeting_url ? (
              <a href={interview.meeting_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                <VideoIcon className="size-3.5" aria-hidden />
                {t.interviews.join}
              </a>
            ) : null}
          </div>
        </div>
        <div className="flex">
          <InterviewDialog
            interview={interview}
            trigger={
              <Button variant="ghost" size="sm">
                <PencilIcon aria-hidden />
                {t.common.edit}
              </Button>
            }
          />
          <ConfirmDelete action={deleteInterviewAction.bind(null, interview.id)} title={t.interviews.deleteTitle} size="icon-sm" />
        </div>
      </CardHeader>
      <CardContent className="grid gap-5">
        {sections.some(([, v]) => v) ? (
          <dl className="grid gap-3 sm:grid-cols-2">
            {sections
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label} className="grid gap-0.5">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-sm whitespace-pre-wrap" dir="auto">
                    {value}
                  </dd>
                </div>
              ))}
          </dl>
        ) : null}
        <Questions interviewId={interview.id} questions={interview.questions} />
        <Documents interviewId={interview.id} documents={interview.documents} locale={locale} />
      </CardContent>
    </Card>
  );
}

function Questions({ interviewId, questions }: { interviewId: string; questions: Props["interview"]["questions"] }) {
  const { t } = useI18n();
  const [adding, setAdding] = useState(false);
  return (
    <section className="grid gap-2" aria-label={t.interviews.questions}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t.interviews.questions}</h3>
        {!adding ? (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <PlusIcon aria-hidden />
            {t.interviews.addQuestion}
          </Button>
        ) : null}
      </div>
      {questions.length === 0 && !adding ? <p className="text-sm text-muted-foreground">{t.interviews.noQuestions}</p> : null}
      <ul className="grid gap-2">
        {questions.map((q) => (
          <QuestionItem key={q.id} interviewId={interviewId} q={q} />
        ))}
      </ul>
      {adding ? <QuestionForm interviewId={interviewId} onDone={() => setAdding(false)} /> : null}
    </section>
  );
}

function QuestionItem({ interviewId, q }: { interviewId: string; q: Props["interview"]["questions"][number] }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  if (editing) return <QuestionForm interviewId={interviewId} q={q} onDone={() => setEditing(false)} />;
  return (
    <li className="rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium" dir="auto">
          {q.question}
        </p>
        <div className="flex shrink-0">
          <Button variant="ghost" size="icon-sm" aria-label={t.common.edit} onClick={() => setEditing(true)}>
            <PencilIcon aria-hidden />
          </Button>
          <ConfirmDelete action={deleteQuestionAction.bind(null, q.id)} size="icon-sm" />
        </div>
      </div>
      {q.answer ? (
        <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground" dir="auto">
          {q.answer}
        </p>
      ) : null}
    </li>
  );
}

function QuestionForm({
  interviewId,
  q,
  onDone,
}: {
  interviewId: string;
  q?: { id: string; question: string; answer: string | null };
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [state, action, isPending] = useActionState(saveQuestionAction, null);
  useResultToast(state, onDone);
  const err = state && !state.ok ? state.fieldErrors?.question?.[0] : undefined;
  return (
    <ActionForm action={action} pending={isPending} className="grid gap-2 rounded-lg border border-dashed p-3">
      <input type="hidden" name="interview_id" value={interviewId} />
      {q ? <input type="hidden" name="id" value={q.id} /> : null}
      <Input name="question" aria-label={t.interviews.question} placeholder={t.interviews.question} defaultValue={q?.question} dir="auto" aria-invalid={err ? true : undefined} autoFocus />
      {err ? <p className="text-xs text-destructive">{translateFieldError(t, err)}</p> : null}
      <Textarea name="answer" aria-label={t.interviews.answer} placeholder={t.interviews.answer} defaultValue={q?.answer ?? ""} rows={3} dir="auto" />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {t.common.cancel}
        </Button>
        <SubmitButton size="sm" pendingLabel={t.common.saving}>
          {t.common.save}
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

function Documents({
  interviewId,
  documents,
  locale,
}: {
  interviewId: string;
  documents: Props["interview"]["documents"];
  locale: "he" | "en";
}) {
  const { t } = useI18n();
  const [state, action, isPending] = useActionState(uploadInterviewDocAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  useResultToast(state, () => formRef.current?.reset());
  const fileErr = state && !state.ok ? state.fieldErrors?.file?.[0] : undefined;

  return (
    <section className="grid gap-2" aria-label={t.interviews.documents}>
      <h3 className="text-sm font-semibold">{t.interviews.documents}</h3>
      {documents.length === 0 ? <p className="text-sm text-muted-foreground">{t.interviews.noDocuments}</p> : null}
      <ul className="grid gap-1">
        {documents.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm">
            <span className="min-w-0 truncate">
              <bdi>{d.file_name}</bdi> <span className="text-xs text-muted-foreground">· {formatBytes(d.size_bytes, locale)}</span>
            </span>
            <span className="flex shrink-0">
              <FileButton kind="interview_doc" id={d.id} mode="download" />
              <ConfirmDelete action={deleteInterviewDocAction.bind(null, d.id)} size="icon-sm" />
            </span>
          </li>
        ))}
      </ul>
      <ActionForm ref={formRef} action={action} pending={isPending} className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input type="hidden" name="interview_id" value={interviewId} />
        <Input
          type="file"
          name="file"
          required
          aria-label={t.interviews.uploadDocument}
          accept=".pdf,.docx,.png,.jpg,.jpeg,.txt"
          aria-invalid={fileErr ? true : undefined}
          className="sm:max-w-xs"
        />
        <SubmitButton variant="outline" size="sm" pendingLabel={t.common.saving}>
          <UploadIcon aria-hidden />
          {t.interviews.uploadDocument}
        </SubmitButton>
      </ActionForm>
      {fileErr ? <p className="text-xs text-destructive">{translateFieldError(t, fileErr)}</p> : null}
    </section>
  );
}
