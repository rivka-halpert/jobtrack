"use client";

import { useActionState, useEffect, useRef } from "react";
import { SparklesIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { extractJobAction } from "@/app/(app)/jobs/import-actions";
import type { JobFormValues } from "./job-form";

export interface ExtractionOutcome {
  mode: "url" | "file";
  fields: JobFormValues;
  usedAi: boolean;
  partial: boolean;
}

export function ImportPanel({ mode, onExtracted }: { mode: "url" | "file"; onExtracted: (o: ExtractionOutcome) => void }) {
  const { t } = useI18n();
  const [state, action] = useActionState(extractJobAction, null);
  const [textState, textAction] = useActionState(extractJobAction, null);
  const handled = useRef<unknown>(null);

  useEffect(() => {
    for (const s of [state, textState]) {
      if (!s || handled.current === s || !s.ok) continue;
      handled.current = s;
      onExtracted({ mode, fields: { ...s.data.fields, status: "saved" }, usedAi: s.data.usedAi, partial: s.data.partial });
    }
  }, [state, textState, mode, onExtracted]);

  const errors = t.importJob.errors as Record<string, string>;
  const message = (s: typeof state) => (s && !s.ok ? translateActionError(t, s.error, errors) : null);

  return (
    <Card>
      <CardContent className="grid gap-5">
        <form action={action} className="grid gap-3">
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
          <FormAlert message={message(state)} />
          <SubmitButton pendingLabel={t.importJob.extracting} className="justify-self-start">
            <SparklesIcon aria-hidden />
            {t.importJob.extract}
          </SubmitButton>
        </form>

        {mode === "url" ? (
          <details className="group rounded-lg border p-3">
            <summary className="cursor-pointer text-sm font-medium">{t.importJob.pasteText}</summary>
            <form action={textAction} className="mt-3 grid gap-3">
              <input type="hidden" name="mode" value="text" />
              <Textarea name="text" rows={8} required dir="auto" aria-label={t.importJob.pasteText} placeholder={t.importJob.pasteTextPlaceholder} />
              <FormAlert message={message(textState)} />
              <SubmitButton variant="outline" pendingLabel={t.importJob.extracting} className="justify-self-start">
                <SparklesIcon aria-hidden />
                {t.importJob.extractFromText}
              </SubmitButton>
            </form>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}
