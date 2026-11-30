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
import { loginAction } from "../actions";

export function LoginForm({
  next,
  notAllowed,
  linkInvalid,
  serviceUnavailable,
  signupEnabled,
}: {
  next?: string;
  notAllowed?: boolean;
  linkInvalid?: boolean;
  serviceUnavailable?: boolean;
  signupEnabled?: boolean;
}) {
  const { t } = useI18n();
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const message =
    state && !state.ok
      ? translateActionError(t, state.error, { invalid_credentials: t.auth.invalidCredentials, email_not_confirmed: t.auth.emailNotConfirmed })
      : notAllowed
        ? t.auth.notAllowed
        : linkInvalid
          ? t.auth.linkInvalid
          : serviceUnavailable
            ? t.auth.serviceUnavailable
            : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl font-semibold">{t.auth.loginTitle}</h1>
        </CardTitle>
        <CardDescription>{t.auth.loginSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <ActionForm action={formAction} pending={isPending} className="grid gap-4" noValidate>
          <FormAlert message={message} />
          <input type="hidden" name="next" value={next ?? ""} />
          <Field label={t.auth.email} name="email" errors={errors} required>
            {(p) => <Input {...p} type="email" autoComplete="username" inputMode="email" className="h-10" />}
          </Field>
          <Field label={t.auth.password} name="password" errors={errors} required>
            {(p) => <Input {...p} type="password" autoComplete="current-password" className="h-10" />}
          </Field>
          <SubmitButton className="h-10 w-full" pendingLabel={t.auth.loggingIn}>
            {t.auth.loginSubmit}
          </SubmitButton>
          <Link
            href="/forgot-password"
            className="justify-self-center text-sm text-primary underline-offset-4 hover:underline"
          >
            {t.auth.forgotLink}
          </Link>
          {signupEnabled ? (
            <Link href="/signup" className="justify-self-center text-sm font-medium text-primary hover:underline">
              {t.auth.signupLink}
            </Link>
          ) : null}
        </ActionForm>
      </CardContent>
    </Card>
  );
}
