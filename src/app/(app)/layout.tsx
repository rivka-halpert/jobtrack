import Link from "next/link";
import { BellIcon, PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { MobileNav } from "@/components/shell/mobile-nav";
import { LogoutButton } from "@/components/shell/logout-button";
import { requireUserOrRedirect } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { countUnreadNotifications, syncInAppNotifications } from "@/lib/data/notifications";
import { cn } from "@/lib/utils";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUserOrRedirect();
  const { t } = await getI18n();
  // Generate due in-app notifications for this user (idempotent; deduplicated in the DB).
  await syncInAppNotifications(user.id);
  const unread = await countUnreadNotifications();

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t.nav.skipToContent}
      </a>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e bg-sidebar lg:flex">
        <div className="flex h-14 items-center px-5">
          <Link href="/" aria-label={t.nav.dashboard}>
            <Logo />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <SidebarNav unread={unread} />
        </div>
        <div className="border-t p-3">
          <p className="mb-2 truncate px-1 text-xs text-muted-foreground" dir="ltr" title={user.email}>
            {user.email}
          </p>
          <LogoutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/70 md:px-6">
          <MobileNav unread={unread} email={user.email} />
          <Link href="/" className="lg:hidden" aria-label={t.nav.dashboard}>
            <Logo showText={false} />
          </Link>
          <div className="flex-1" />
          <Link href="/jobs/new" className={cn(buttonVariants({ size: "lg" }), "h-9 px-3")}>
            <PlusIcon aria-hidden />
            <span className="hidden sm:inline">{t.nav.quickAdd}</span>
            <span className="sr-only sm:hidden">{t.nav.quickAdd}</span>
          </Link>
          <Link
            href="/notifications"
            className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "relative")}
            aria-label={
              unread > 0
                ? `${t.nav.notifications} (${unread})`
                : t.nav.notifications
            }
          >
            <BellIcon aria-hidden />
            {unread > 0 ? (
              <span className="absolute end-1 top-1 size-2.5 rounded-full bg-destructive ring-2 ring-background" />
            ) : null}
          </Link>
          <LocaleSwitcher compact />
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none md:px-6 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
