import Link from "next/link";
import {
  AwardIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarClockIcon,
  HourglassIcon,
  PlusIcon,
  SendIcon,
  XCircleIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatTile } from "@/components/stat-tile";
import { ColumnChart, RankedBars, RateTile } from "@/components/charts/charts";
import { StatusBadge } from "@/components/jobs/status-badge";
import { getI18n } from "@/lib/i18n/server";
import { intlLocale } from "@/lib/i18n/config";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/i18n/format";
import { loadAnalyticsData, loadDashboardWidgets } from "@/lib/data/analytics";
import { applicationsOverTime, computeAnalytics, computeDashboardStats } from "@/lib/domain/analytics";

export default async function DashboardPage() {
  const { t, locale } = await getI18n();
  const now = new Date();
  const [data, widgets] = await Promise.all([loadAnalyticsData(), loadDashboardWidgets()]);

  const newJob = (
    <Link href="/jobs/new" className={buttonVariants({ size: "lg" })}>
      <PlusIcon aria-hidden />
      {t.nav.quickAdd}
    </Link>
  );

  if (data.jobs.length === 0) {
    return (
      <>
        <PageHeader title={t.dashboard.title} description={t.dashboard.subtitle} />
        <EmptyState icon={BriefcaseBusinessIcon} title={t.dashboard.emptyTitle} description={t.dashboard.emptyBody} action={newJob} />
      </>
    );
  }

  const stats = computeDashboardStats(data.jobs, data.history, data.interviews, now);
  const all = computeAnalytics(data.jobs, data.history, data.interviews, { from: null, to: null });
  const weekFmt = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", timeZone: "UTC" });
  const overTime = applicationsOverTime(data.jobs, now, 12).map((w) => ({
    label: weekFmt.format(new Date(`${w.week}T00:00:00Z`)),
    value: w.count,
  }));
  const fmt = (n: number) => formatNumber(n, locale);
  const s = t.dashboard.stats;
  const w = t.dashboard.widgets;

  return (
    <>
      <PageHeader title={t.dashboard.title} description={t.dashboard.subtitle} actions={newJob} />

      <section aria-label={t.dashboard.title} className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatTile label={s.totalJobs} value={fmt(stats.totalJobs)} icon={BriefcaseBusinessIcon} href="/jobs" />
        <StatTile label={s.applied} value={fmt(stats.applied)} icon={SendIcon} />
        <StatTile label={s.waiting} value={fmt(stats.waiting)} icon={HourglassIcon} href="/jobs?group=noResponse" />
        <StatTile label={s.companiesContacted} value={fmt(stats.companiesContacted)} icon={Building2Icon} />
        <StatTile label={s.interviewsScheduled} value={fmt(stats.interviewsScheduled)} icon={CalendarClockIcon} href="/interviews" />
        <StatTile label={s.offers} value={fmt(stats.offers)} icon={AwardIcon} href="/jobs?status=offer" />
        <StatTile label={s.rejected} value={fmt(stats.rejected)} icon={XCircleIcon} href="/jobs?status=rejected" />
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        <RateTile label={t.dashboard.charts.responseRate} value={stats.responseRate} />
        <RateTile label={t.dashboard.charts.interviewConversion} value={stats.interviewConversion} />
        <RateTile label={t.dashboard.charts.successRate} value={stats.successRate} />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.dashboard.charts.overTime}</CardTitle>
          </CardHeader>
          <CardContent>
            <ColumnChart data={overTime} valueLabel={t.dashboard.charts.applications} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.charts.statusDistribution}</CardTitle>
          </CardHeader>
          <CardContent>
            <RankedBars
              valueLabel={t.dashboard.charts.statusDistribution}
              data={stats.statusDistribution.map((d) => ({ label: t.status[d.status], value: d.count }))}
            />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.charts.bySource}</CardTitle>
          </CardHeader>
          <CardContent>
            {all.bySource.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.analytics.empty}</p>
            ) : (
              <RankedBars
                valueLabel={t.dashboard.charts.bySource}
                data={all.bySource.map((r) => ({ label: t.source[r.key as keyof typeof t.source] ?? r.key, value: r.applications }))}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{w.upcomingInterviews}</CardTitle>
            <Link href="/interviews" className="text-xs text-primary hover:underline">
              {w.viewAll}
            </Link>
          </CardHeader>
          <CardContent>
            {widgets.upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">{w.noUpcomingInterviews}</p>
            ) : (
              <ul className="grid gap-2">
                {widgets.upcoming.map((i) => (
                  <li key={i.id} className="rounded-lg border p-2.5 text-sm">
                    <Link href={`/jobs/${i.job?.id}?tab=interviews`} className="font-medium hover:underline" dir="auto">
                      {i.job?.title} — {i.job?.company?.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(i.scheduled_at, locale)} · {formatRelative(i.scheduled_at, locale, now)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{w.pendingFollowups}</CardTitle>
            <Link href="/followups" className="text-xs text-primary hover:underline">
              {w.viewAll}
            </Link>
          </CardHeader>
          <CardContent>
            {widgets.followups.length === 0 ? (
              <p className="text-sm text-muted-foreground">{w.noPendingFollowups}</p>
            ) : (
              <ul className="grid gap-2">
                {widgets.followups.map((r) => {
                  const overdue = new Date(r.due_at).getTime() < now.getTime();
                  return (
                    <li key={r.id} className="rounded-lg border p-2.5 text-sm">
                      <Link href={`/jobs/${r.job?.id}?tab=followups`} className="font-medium hover:underline" dir="auto">
                        {r.job?.title} — {r.job?.company?.name}
                      </Link>
                      <p className={overdue ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>
                        {formatDateTime(r.due_at, locale)} · {formatRelative(r.due_at, locale, now)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{w.overdueTasks}</CardTitle>
          </CardHeader>
          <CardContent>
            {widgets.overdueTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">{w.noOverdueTasks}</p>
            ) : (
              <ul className="grid gap-2">
                {widgets.overdueTasks.map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm">
                    <span className="min-w-0 truncate font-medium" dir="auto">
                      {task.title}
                    </span>
                    <span className="shrink-0 text-xs font-medium text-destructive">
                      {task.due_at ? formatRelative(task.due_at, locale, now) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{w.recentlyUpdated}</CardTitle>
            <Link href="/jobs" className="text-xs text-primary hover:underline">
              {w.viewAll}
            </Link>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {widgets.recent.map((j) => (
                <li key={j.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <Link href={`/jobs/${j.id}`} className="block truncate text-sm font-medium hover:underline" dir="auto">
                      {j.title}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {j.company?.name} · {formatRelative(j.updated_at, locale, now)}
                    </p>
                  </div>
                  <StatusBadge status={j.status} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
