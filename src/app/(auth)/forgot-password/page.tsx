"use client";

import { ActionForm } from "@/components/forms/action-form";
import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import { requestPasswordResetAction } from "../actions";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const params = useSearchParams();
  const [state, formAction, isPending] = useActionState(requestPasswordResetAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const sent = state?.ok === true;
  const error =
    state && !state.ok
      ? translateActionError(t, state.error)
      : params.get("error") === "link_invalid"
        ? t.auth.linkInvalid
        : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl font-semibold">{t.auth.forgotTitle}</h1>
        </CardTitle>
        <CardDescription>{t.auth.forgotSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="grid gap-4">
            <FormAlert variant="success" message={t.auth.linkSent} />
            <Link href="/login" className="justify-self-center text-sm text-primary hover:underline">
              {t.auth.backToLogin}
            </Link>
          </div>
        ) : (
          <ActionForm action={formAction} pending={isPending} className="grid gap-4" noValidate>
            <FormAlert message={error} />
            <Field label={t.auth.email} name="email" errors={errors} required>
              {(p) => <Input {...p} type="email" autoComplete="email" className="h-10" />}
            </Field>
            <SubmitButton className="h-10 w-full" pendingLabel={t.auth.sending}>
              {t.auth.sendLink}
            </SubmitButton>
            <Link href="/login" className="justify-self-center text-sm text-primary hover:underline">
              {t.auth.backToLogin}
            </Link>
          </ActionForm>
        )}
      </CardContent>
    </Card>
  );
}
