import type { Metadata } from "next";
import { BarChart3Icon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatTile } from "@/components/stat-tile";
import { GroupedColumns, RankedBars, RateTile } from "@/components/charts/charts";
import { RangeFilter } from "@/components/charts/range-filter";
import { getI18n } from "@/lib/i18n/server";
import { interpolate, intlLocale } from "@/lib/i18n/config";
import { formatNumber, formatPercent } from "@/lib/i18n/format";
import { loadAnalyticsData } from "@/lib/data/analytics";
import { computeAnalytics, rangeFromPreset, type DateRange } from "@/lib/domain/analytics";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.analytics.title };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const preset = typeof sp.range === "string" ? sp.range : "all";
  const from = typeof sp.from === "string" && ISO.test(sp.from) ? sp.from : null;
  const to = typeof sp.to === "string" && ISO.test(sp.to) ? sp.to : null;
  const range: DateRange = from || to ? { from, to } : rangeFromPreset(preset, new Date());

  const data = await loadAnalyticsData();
  const a = computeAnalytics(data.jobs, data.history, data.interviews, range);
  const m = t.analytics.metrics;
  const days = (v: number | null) => (v === null ? t.analytics.notAvailable : interpolate(t.analytics.daysValue, { value: formatNumber(v, locale, 1) }));
  const monthFmt = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", year: "2-digit", timeZone: "UTC" });

  const groupTable = (rows: typeof a.bySource, labelOf: (k: string) => string) => (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th scope="col" className="py-2 text-start font-medium" />
            <th scope="col" className="py-2 text-end font-medium">{t.analytics.monthlyApplied}</th>
            <th scope="col" className="py-2 text-end font-medium">{t.analytics.monthlyResponses}</th>
            <th scope="col" className="py-2 text-end font-medium">{t.analytics.monthlyInterviews}</th>
            <th scope="col" className="py-2 text-end font-medium">{m.responseRate}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b last:border-0">
              <th scope="row" className="py-2 text-start font-normal">{labelOf(r.key)}</th>
              <td className="py-2 text-end tabular-nums">{r.applications}</td>
              <td className="py-2 text-end tabular-nums">{r.responses}</td>
              <td className="py-2 text-end tabular-nums">{r.interviews}</td>
              <td className="py-2 text-end tabular-nums">{formatPercent(r.responseRate, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <PageHeader title={t.analytics.title} description={t.analytics.subtitle} />
      <RangeFilter preset={from || to ? "" : preset} from={from} to={to} />

      {a.totalApplications === 0 ? (
        <EmptyState icon={BarChart3Icon} title={t.analytics.empty} />
      ) : (
        <div className="grid gap-4">
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            <StatTile label={m.totalApplications} value={formatNumber(a.totalApplications, locale)} />
            <StatTile label={m.avgResponseDays} value={days(a.avgResponseDays)} />
            <StatTile label={m.avgFirstInterviewDays} value={days(a.avgFirstInterviewDays)} />
            <RateTile label={m.responseRate} value={a.responseRate} />
            <RateTile label={m.interviewRate} value={a.interviewRate} />
            <RateTile label={m.offerRate} value={a.offerRate} />
            <RateTile label={m.rejectionRate} value={a.rejectionRate} />
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{t.analytics.monthly}</CardTitle>
              </CardHeader>
              <CardContent>
                <GroupedColumns
                  data={a.monthly.map((row) => ({ ...row, label: monthFmt.format(new Date(`${row.month}-01T00:00:00Z`)) }))}
                  series={[
                    { key: "applied", label: t.analytics.monthlyApplied },
                    { key: "responses", label: t.analytics.monthlyResponses },
                    { key: "interviews", label: t.analytics.monthlyInterviews },
                    { key: "offers", label: t.analytics.monthlyOffers },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t.analytics.breakdown}</CardTitle>
              </CardHeader>
              <CardContent>
                <RankedBars
                  valueLabel={t.analytics.breakdown}
                  data={[
                    { label: t.statusGroup.noResponse, value: a.breakdown.noResponse },
                    { label: t.statusGroup.active, value: a.breakdown.active },
                    { label: t.statusGroup.offer, value: a.breakdown.offer },
                    { label: t.statusGroup.rejected, value: a.breakdown.rejected },
                    { label: t.statusGroup.closed, value: a.breakdown.closed },
                  ]}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t.analytics.bySource}</CardTitle>
              </CardHeader>
              <CardContent>{groupTable(a.bySource, (k) => t.source[k as keyof typeof t.source] ?? k)}</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t.analytics.byCategory}</CardTitle>
              </CardHeader>
              <CardContent>{groupTable(a.byCategory, (k) => k || t.analytics.uncategorized)}</CardContent>
            </Card>
          </div>
        </div>
      )}

      <details className="mt-6 rounded-xl border bg-card p-4 text-sm">
        <summary className="cursor-pointer font-medium">{t.analytics.definitions}</summary>
        <p className="mt-2 text-muted-foreground">{t.analytics.definitionsBody}</p>
      </details>
    </>
  );
}
