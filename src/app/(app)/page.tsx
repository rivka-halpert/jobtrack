import Link from "next/link";
import { BriefcaseBusinessIcon, PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { getI18n } from "@/lib/i18n/server";

export default async function DashboardPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.dashboard.title} description={t.dashboard.subtitle} />
      <EmptyState
        icon={BriefcaseBusinessIcon}
        title={t.dashboard.emptyTitle}
        description={t.dashboard.emptyBody}
        action={
          <Link href="/jobs/new" className={buttonVariants()}>
            <PlusIcon aria-hidden />
            {t.nav.quickAdd}
          </Link>
        }
      />
    </>
  );
}
