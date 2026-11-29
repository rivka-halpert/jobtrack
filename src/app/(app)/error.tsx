"use client";

import { useEffect } from "react";
import { TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    // Only the digest is logged — never error details that may contain user data.
    console.error("app.error_boundary", error.digest);
  }, [error.digest]);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlertIcon aria-hidden />
      </span>
      <h1 className="text-lg font-semibold">{t.common.errorPageTitle}</h1>
      <p className="text-sm text-muted-foreground">{t.common.errorGeneric}</p>
      <Button onClick={reset}>{t.common.tryAgain}</Button>
    </div>
  );
}
