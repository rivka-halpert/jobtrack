"use client";

import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { logoutAction } from "@/app/(auth)/actions";

export function LogoutButton() {
  const { t } = useI18n();
  return (
    <form action={logoutAction}>
      <Button type="submit" variant="ghost" className="h-10 w-full justify-start gap-3">
        <LogOutIcon className="rtl:rotate-180" aria-hidden />
        {t.nav.logout}
      </Button>
    </form>
  );
}
