"use client";

import { useActionState, useState, type ReactElement, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/forms/action-form";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import type { ActionResult } from "@/lib/actions";

interface FormDialogProps<T> {
  title: string;
  description?: string;
  trigger: ReactElement;
  action: (prev: ActionResult<T> | null, formData: FormData) => Promise<ActionResult<T>>;
  children: (errors: Record<string, string[]> | undefined) => ReactNode;
  submitLabel?: string;
  successMessage?: string;
  errorMessages?: Record<string, string>;
  onSuccess?: (data: T) => void;
  wide?: boolean;
}

/** Dialog wrapping a server-action form: pending state, inline errors, toast, auto-close. */
export function FormDialog<T>({
  title,
  description,
  trigger,
  action,
  children,
  submitLabel,
  successMessage,
  errorMessages,
  onSuccess,
  wide,
}: FormDialogProps<T>) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, formAction, isPending] = useActionState(async (prev: ActionResult<T> | null, fd: FormData) => {
    const res = await action(prev, fd);
    if (res.ok) {
      toast.success(successMessage ?? t.common.savedToast);
      setOpen(false);
      setFormKey((k) => k + 1);
      onSuccess?.(res.data);
      router.refresh();
    }
    return res;
  }, null);

  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const formError =
    state && !state.ok && state.error !== "validation" ? translateActionError(t, state.error, errorMessages) : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className={wide ? "max-h-[92dvh] overflow-y-auto sm:max-w-2xl" : "max-h-[92dvh] overflow-y-auto sm:max-w-lg"}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <ActionForm key={formKey} action={formAction} pending={isPending} className="grid gap-4" noValidate>
          <FormAlert message={formError ?? (errors ? t.common.errorValidation : null)} />
          {children(errors)}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{t.common.cancel}</DialogClose>
            <SubmitButton pendingLabel={t.common.saving}>{submitLabel ?? t.common.save}</SubmitButton>
          </DialogFooter>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
