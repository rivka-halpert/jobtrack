"use client";

import { useTransition } from "react";
import { LanguagesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { setLocaleAction } from "@/app/actions/locale";
import { cn } from "@/lib/utils";

/** Toggles between Hebrew (RTL) and English (LTR). */
export function LocaleSwitcher({ className, compact }: { className?: string; compact?: boolean }) {
  const { locale, t } = useI18n();
  const [pending, startTransition] = useTransition();
  const target = locale === "he" ? "en" : "he";
  const label = target === "en" ? t.common.english : t.common.hebrew;

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon" : "sm"}
      className={cn(className)}
      disabled={pending}
      aria-label={`${t.common.language}: ${label}`}
      lang={target}
      onClick={() =>
        startTransition(async () => {
          await setLocaleAction(target);
        })
      }
    >
      <LanguagesIcon aria-hidden />
      {compact ? null : <span>{label}</span>}
    </Button>
  );
}
