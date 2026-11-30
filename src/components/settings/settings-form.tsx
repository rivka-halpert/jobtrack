"use client";

import { ActionForm } from "@/components/forms/action-form";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { saveSettingsAction } from "@/app/(app)/settings/actions";

export interface SettingsValues {
  full_name: string | null;
  timezone: string;
  followup_intervals: number[];
  followup_auto_create: boolean;
  email_notifications: boolean;
  notify_followups: boolean;
  notify_interviews: boolean;
  notify_overdue_tasks: boolean;
  notify_custom: boolean;
  interview_reminder_hours: number;
  ai_enabled: boolean;
  ai_model_tier: string;
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 text-sm">
      <span>{label}</span>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-primary" />
    </label>
  );
}

export function SettingsForm({ values, aiConfigured }: { values: SettingsValues; aiConfigured: boolean }) {
  const { t } = useI18n();
  const s = t.settings;
  const [state, action, isPending] = useActionState(saveSettingsAction, null);
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.ok) toast.success(t.common.savedToast);
  }, [state, t]);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <ActionForm action={action} pending={isPending} className="grid gap-4" noValidate>
      <FormAlert message={state && !state.ok ? translateActionError(t, state.error) : null} />
      <Card>
        <CardHeader>
          <CardTitle>{s.profile}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={s.fullName} name="full_name" errors={errors} hint={t.common.optional}>
            {(p) => <Input {...p} defaultValue={values.full_name ?? ""} dir="auto" />}
          </Field>
          <Field label={s.timezone} name="timezone" errors={errors}>
            {(p) => <Input {...p} defaultValue={values.timezone} dir="ltr" />}
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{s.followups}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label={s.intervals} name="followup_intervals" errors={errors} hint={s.intervalsHint}>
            {(p) => <Input {...p} defaultValue={values.followup_intervals.join(", ")} dir="ltr" inputMode="numeric" />}
          </Field>
          <Toggle name="followup_auto_create" label={s.autoCreate} defaultChecked={values.followup_auto_create} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{s.notifications}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          <Toggle name="email_notifications" label={s.emailNotifications} defaultChecked={values.email_notifications} />
          <Toggle name="notify_followups" label={s.notifyFollowups} defaultChecked={values.notify_followups} />
          <Toggle name="notify_interviews" label={s.notifyInterviews} defaultChecked={values.notify_interviews} />
          <Toggle name="notify_overdue_tasks" label={s.notifyOverdue} defaultChecked={values.notify_overdue_tasks} />
          <Toggle name="notify_custom" label={s.notifyCustom} defaultChecked={values.notify_custom} />
          <Field label={s.interviewHours} name="interview_reminder_hours" errors={errors} className="mt-2 sm:max-w-xs">
            {(p) => <Input {...p} type="number" min={1} max={168} defaultValue={values.interview_reminder_hours} dir="ltr" />}
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{s.aiSection}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {!aiConfigured ? <FormAlert variant="error" message={s.aiKeyMissing} /> : null}
          <Toggle name="ai_enabled" label={s.aiEnabled} defaultChecked={values.ai_enabled} />
          <p className="text-xs text-muted-foreground">{s.aiEnabledHint}</p>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">{s.aiModel}</legend>
            {(["quality", "economy"] as const).map((tier) => (
              <label key={tier} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm">
                <input type="radio" name="ai_model_tier" value={tier} defaultChecked={values.ai_model_tier === tier} className="size-4 accent-primary" />
                <span>{tier === "quality" ? s.aiModelQuality : s.aiModelEconomy}</span>
              </label>
            ))}
          </fieldset>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <SubmitButton pendingLabel={t.common.saving}>{t.common.save}</SubmitButton>
      </div>
    </ActionForm>
  );
}
