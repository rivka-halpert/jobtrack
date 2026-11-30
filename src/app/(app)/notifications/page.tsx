import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { getI18n } from "@/lib/i18n/server";
import { listNotifications } from "@/lib/data/notifications";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.notifications.title };
}

export default async function NotificationsPage() {
  const { t } = await getI18n();
  const items = await listNotifications();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.notifications.title} description={t.notifications.subtitle} />
      <NotificationList items={items} />
    </div>
  );
}
