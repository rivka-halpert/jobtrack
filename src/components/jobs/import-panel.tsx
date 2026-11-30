"use client";

import { ActionForm } from "@/components/forms/action-form";
import { useActionState, useEffect, useRef } from "react";
import { SparklesIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { UseAiCheckbox } from "@/components/forms/use-ai-checkbox";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { extractJobAction } from "@/app/(app)/jobs/import-actions";
import type { JobFormValues } from "./job-form";

export interface ExtractionOutcome {
  mode: "url" | "file";
  fields: JobFormValues;
  method: "ai" | "page" | "text";
  partial: boolean;
}

export interface AiAvailability {
  available: boolean;
  defaultOn: boolean;
}

export function ImportPanel({
  mode,
  ai,
  onExtracted,
}: {
  mode: "url" | "file";
  ai: AiAvailability;
  onExtracted: (o: ExtractionOutcome) => void;
}) {
  const { t } = useI18n();
  const [state, action, isPending] = useActionState(extractJobAction, null);
  const [textState, textAction, isTextPending] = useActionState(extractJobAction, null);
  const handled = useRef<unknown>(null);

  useEffect(() => {
    for (const s of [state, textState]) {
      if (!s || handled.current === s || !s.ok) continue;
      handled.current = s;
      onExtracted({ mode, fields: { ...s.data.fields, status: "saved" }, method: s.data.method, partial: s.data.partial });
    }
  }, [state, textState, mode, onExtracted]);

  const errors = t.importJob.errors as Record<string, string>;
  const message = (s: typeof state) => (s && !s.ok ? translateActionError(t, s.error, errors) : null);

  return (
    <Card>
      <CardContent className="grid gap-5">
        <ActionForm action={action} pending={isPending} className="grid gap-3">
          <input type="hidden" name="mode" value={mode} />
          {mode === "url" ? (
            <div className="grid gap-1.5">
              <Label htmlFor="import-url">{t.importJob.urlLabel}</Label>
              <Input id="import-url" name="url" type="url" required placeholder={t.importJob.urlPlaceholder} />
            </div>
          ) : (
            <div className="grid gap-1.5">
              <Label htmlFor="import-file">{t.importJob.fileLabel}</Label>
              <Input id="import-file" name="file" type="file" required accept=".pdf,.docx,.png,.jpg,.jpeg,.txt" aria-describedby="import-file-hint" />
              <p id="import-file-hint" className="text-xs text-muted-foreground">
                {t.importJob.fileHint}
              </p>
            </div>
          )}
          <UseAiCheckbox available={ai.available} defaultChecked={ai.defaultOn} />
          <FormAlert message={message(state)} />
          <SubmitButton pendingLabel={t.importJob.extracting} className="justify-self-start">
            <SparklesIcon aria-hidden />
            {t.importJob.extract}
          </SubmitButton>
        </ActionForm>

        {mode === "url" ? (
          <details className="group rounded-lg border p-3">
            <summary className="cursor-pointer text-sm font-medium">{t.importJob.pasteText}</summary>
            <ActionForm action={textAction} pending={isTextPending} className="mt-3 grid gap-3">
              <input type="hidden" name="mode" value="text" />
              <Textarea name="text" rows={8} required dir="auto" aria-label={t.importJob.pasteText} placeholder={t.importJob.pasteTextPlaceholder} />
              <UseAiCheckbox available={ai.available} defaultChecked={ai.defaultOn} />
              <FormAlert message={message(textState)} />
              <SubmitButton variant="outline" pendingLabel={t.importJob.extracting} className="justify-self-start">
                <SparklesIcon aria-hidden />
                {t.importJob.extractFromText}
              </SubmitButton>
            </ActionForm>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}
