"use client";

import { ActionForm } from "@/components/forms/action-form";
import Link from "next/link";
import { useActionState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { updatePasswordAction } from "../actions";

export default function ResetPasswordPage() {
  const { t } = useI18n();
  const [state, formAction, isPending] = useActionState(updatePasswordAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const done = state?.ok === true;
  const error =
    state && !state.ok && state.error !== "validation"
      ? translateActionError(t, state.error, {
          link_invalid: t.auth.linkInvalid,
          weak_password: t.validation.passwordWeak,
        })
      : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl font-semibold">{t.auth.resetTitle}</h1>
        </CardTitle>
        <CardDescription>{t.auth.passwordHint}</CardDescription>
      </CardHeader>
      <CardContent>
        {done ? (
          <div className="grid gap-4">
            <FormAlert variant="success" message={t.auth.passwordUpdated} />
            <Link href="/" className="justify-self-center text-sm text-primary hover:underline">
              {t.common.goHome}
            </Link>
          </div>
        ) : (
          <ActionForm action={formAction} pending={isPending} className="grid gap-4" noValidate>
            <FormAlert message={error} />
            <Field label={t.auth.newPassword} name="password" errors={errors} required>
              {(p) => <Input {...p} type="password" autoComplete="new-password" className="h-10" />}
            </Field>
            <Field label={t.auth.confirmPassword} name="confirm" errors={errors} required>
              {(p) => <Input {...p} type="password" autoComplete="new-password" className="h-10" />}
            </Field>
            <SubmitButton className="h-10 w-full" pendingLabel={t.common.saving}>
              {t.auth.updatePassword}
            </SubmitButton>
          </ActionForm>
        )}
      </CardContent>
    </Card>
  );
}
