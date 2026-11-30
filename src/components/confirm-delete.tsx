"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { translateActionError } from "@/lib/i18n/errors";
import type { ActionResult } from "@/lib/actions";

interface ConfirmDeleteProps {
  action: () => Promise<ActionResult<unknown>>;
  title?: string;
  description?: string;
  /** Where to go after a successful delete (e.g. back to the list). */
  redirectTo?: string;
  errorMessages?: Record<string, string>;
  trigger?: ReactNode;
  label?: string;
  size?: "sm" | "default" | "icon" | "icon-sm";
}

export function ConfirmDelete({
  action,
  title,
  description,
  redirectTo,
  errorMessages,
  trigger,
  label,
  size = "sm",
}: ConfirmDeleteProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const onConfirm = () =>
    startTransition(async () => {
      const res = await action();
      if (res.ok) {
        setOpen(false);
        toast.success(t.common.deletedToast);
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      } else {
        toast.error(translateActionError(t, res.error, errorMessages));
      }
    });

  const isIcon = size === "icon" || size === "icon-sm";

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          (trigger as React.ReactElement) ?? (
            <Button variant="ghost" size={size} className="text-destructive hover:text-destructive" aria-label={isIcon ? (label ?? t.common.delete) : undefined}>
              <Trash2Icon aria-hidden />
              {isIcon ? null : (label ?? t.common.delete)}
            </Button>
          )
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title ?? t.common.deleteConfirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>{description ?? t.common.deleteConfirmBody}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t.common.cancel}</AlertDialogCancel>
          <Button variant="destructive" onClick={onConfirm} disabled={pending} aria-busy={pending || undefined}>
            {pending ? t.common.deleting : t.common.delete}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
