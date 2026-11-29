"use client";

import { useState } from "react";
import { MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/logo";
import { useI18n } from "@/lib/i18n/client";
import { SidebarNav } from "./sidebar-nav";
import { LogoutButton } from "./logout-button";

export function MobileNav({ unread, email }: { unread: number; email: string }) {
  const { t, dir } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label={t.nav.menu}>
            <MenuIcon aria-hidden />
          </Button>
        }
      />
      <SheetContent side={dir === "rtl" ? "right" : "left"} className="w-72 p-0">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle>
            <Logo />
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-1 flex-col overflow-y-auto px-3 py-2">
          <SidebarNav unread={unread} onNavigate={() => setOpen(false)} />
        </div>
        <div className="border-t p-3">
          <p className="mb-2 truncate px-1 text-xs text-muted-foreground" dir="ltr">
            {email}
          </p>
          <LogoutButton />
        </div>
      </SheetContent>
    </Sheet>
  );
}
