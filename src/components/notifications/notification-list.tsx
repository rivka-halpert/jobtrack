"use client";

import Link from "next/link";
import { useTransition } from "react";
import { BellIcon, CalendarClockIcon, CheckCheckIcon, ClockAlertIcon, MailCheckIcon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { useI18n } from "@/lib/i18n/client";
import { interpolate } from "@/lib/i18n/config";
import { formatDateTime } from "@/lib/i18n/format";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/app/(app)/notifications/actions";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  type: "follow_up" | "interview" | "task_overdue" | "custom" | "system" | string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  email_status: "pending" | "sent" | "skipped" | "failed";
  created_at: string;
}

const ICONS = { follow_up: SendIcon, interview: CalendarClockIcon, task_overdue: ClockAlertIcon } as const;

export function NotificationList({ items }: { items: Item[] }) {
  const { t, locale } = useI18n();
  const [pending, start] = useTransition();
  const unread = items.filter((i) => !i.read_at).length;

  if (items.length === 0) return <EmptyState icon={BellIcon} title={t.notifications.empty} />;

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{interpolate(t.notifications.unread, { count: unread })}</p>
        {unread > 0 ? (
          <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => void (await markAllNotificationsReadAction()))}>
            <CheckCheckIcon aria-hidden />
            {t.notifications.markAllRead}
          </Button>
        ) : null}
      </div>
      <ul className="grid gap-2">
        {items.map((n) => {
          const Icon = ICONS[n.type as keyof typeof ICONS] ?? BellIcon;
          const typeLabel = t.notifications.types[n.type as keyof typeof t.notifications.types] ?? n.type;
          return (
            <li key={n.id} className={cn("flex items-start gap-3 rounded-xl border bg-card p-3", !n.read_at && "border-primary/40 bg-accent/40")}>
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                {n.link ? (
                  <Link
                    href={n.link}
                    onClick={() => (!n.read_at ? start(async () => void (await markNotificationReadAction(n.id))) : undefined)}
                    className="font-medium hover:underline"
                    dir="auto"
                  >
                    {n.title}
                  </Link>
                ) : (
                  <p className="font-medium" dir="auto">{n.title}</p>
                )}
                {n.body ? <p className="text-sm text-muted-foreground" dir="auto">{n.body}</p> : null}
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span>{typeLabel}</span>·<span>{formatDateTime(n.created_at, locale)}</span>
                  {n.email_status === "sent" ? (
                    <span className="inline-flex items-center gap-1">
                      · <MailCheckIcon className="size-3.5" aria-hidden />
                      {t.notifications.emailStatus.sent}
                    </span>
                  ) : n.email_status === "failed" ? (
                    <span className="text-destructive">· {t.notifications.emailStatus.failed}</span>
                  ) : null}
                </p>
              </div>
              {!n.read_at ? (
                <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(async () => void (await markNotificationReadAction(n.id)))}>
                  {t.notifications.markRead}
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
