"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActionForm } from "@/components/forms/action-form";
import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { signupAction } from "../actions";

export function SignupForm() {
  const { t } = useI18n();
  const [state, formAction, isPending] = useActionState(signupAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const done = state?.ok === true;
  const message =
    state && !state.ok && state.error !== "validation"
      ? translateActionError(t, state.error, { signup_disabled: t.auth.signupDisabled })
      : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl font-semibold">{t.auth.signupTitle}</h1>
        </CardTitle>
        <CardDescription>{t.auth.signupSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {done ? (
          <div className="grid gap-4">
            <FormAlert variant="success" message={t.auth.checkEmail} />
            <Link href="/login" className="justify-self-center text-sm text-primary hover:underline">
              {t.auth.backToLogin}
            </Link>
          </div>
        ) : (
          <ActionForm action={formAction} pending={isPending} className="grid gap-4" noValidate>
            <FormAlert message={message ?? (errors ? t.common.errorValidation : null)} />
            <Field label={t.auth.fullName} name="full_name" errors={errors}>
              {(p) => <Input {...p} autoComplete="name" dir="auto" className="h-10" />}
            </Field>
            <Field label={t.auth.email} name="email" errors={errors} required>
              {(p) => <Input {...p} type="email" autoComplete="email" className="h-10" />}
            </Field>
            <Field label={t.auth.password} name="password" errors={errors} required hint={t.auth.passwordHint}>
              {(p) => <Input {...p} type="password" autoComplete="new-password" className="h-10" />}
            </Field>
            <Field label={t.auth.confirmPassword} name="confirm" errors={errors} required>
              {(p) => <Input {...p} type="password" autoComplete="new-password" className="h-10" />}
            </Field>
            <SubmitButton className="h-10 w-full" pendingLabel={t.auth.signingUp}>
              {t.auth.signupSubmit}
            </SubmitButton>
            <Link href="/login" className="justify-self-center text-sm text-primary hover:underline">
              {t.auth.haveAccount}
            </Link>
          </ActionForm>
        )}
      </CardContent>
    </Card>
  );
}
