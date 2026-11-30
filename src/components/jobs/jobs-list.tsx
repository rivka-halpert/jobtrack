"use client";

import Link from "next/link";
import { MapPinIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/jobs/status-badge";
import { useI18n } from "@/lib/i18n/client";
import { formatDate, formatMoney } from "@/lib/i18n/format";
import type { JobStatus } from "@/lib/domain/status";
import type { Locale } from "@/lib/i18n/config";

export interface JobRowView {
  id: string;
  title: string;
  status: JobStatus;
  applied_at: string | null;
  updated_at: string;
  location: string | null;
  work_arrangement: "onsite" | "hybrid" | "remote" | null;
  source: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  company: { id: string; name: string };
}

export function salaryLabel(j: Pick<JobRowView, "salary_min" | "salary_max" | "salary_currency">, locale: Locale) {
  if (j.salary_min === null && j.salary_max === null) return null;
  if (j.salary_min !== null && j.salary_max !== null && j.salary_min !== j.salary_max) {
    return `${formatMoney(j.salary_min, j.salary_currency, locale)}–${formatMoney(j.salary_max, j.salary_currency, locale)}`;
  }
  return formatMoney(j.salary_min ?? j.salary_max, j.salary_currency, locale);
}

export function JobsTable({ jobs }: { jobs: JobRowView[] }) {
  const { t, locale } = useI18n();
  const f = t.jobs.fields;
  return (
    <>
      {/* Desktop: table */}
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{f.title}</TableHead>
              <TableHead>{f.company}</TableHead>
              <TableHead>{f.status}</TableHead>
              <TableHead>{f.appliedAt}</TableHead>
              <TableHead className="hidden lg:table-cell">{f.source}</TableHead>
              <TableHead className="hidden lg:table-cell">{f.updatedAt}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((j) => (
              <TableRow key={j.id}>
                <TableCell className="max-w-72">
                  <Link href={`/jobs/${j.id}`} className="block truncate font-medium hover:underline" dir="auto">
                    {j.title}
                  </Link>
                  {j.location ? <span className="block truncate text-xs text-muted-foreground">{j.location}</span> : null}
                </TableCell>
                <TableCell className="max-w-48 truncate">
                  <Link href={`/companies/${j.company.id}`} className="hover:underline">
                    {j.company.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={j.status} />
                </TableCell>
                <TableCell className="tabular-nums">{j.applied_at ? formatDate(j.applied_at, locale) : "—"}</TableCell>
                <TableCell className="hidden lg:table-cell">{t.source[j.source as keyof typeof t.source] ?? j.source}</TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">{formatDate(j.updated_at, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Mobile: cards */}
      <div className="md:hidden">
        <JobsCards jobs={jobs} />
      </div>
    </>
  );
}

export function JobsCards({ jobs }: { jobs: JobRowView[] }) {
  const { t, locale } = useI18n();
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {jobs.map((j) => {
        const salary = salaryLabel(j, locale);
        return (
          <li key={j.id}>
            <Card className="relative h-full gap-2 p-4 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/jobs/${j.id}`}
                    className="line-clamp-2 font-semibold after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                    dir="auto"
                  >
                    {j.title}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">{j.company.name}</p>
                </div>
                <StatusBadge status={j.status} />
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {j.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="size-3.5" aria-hidden />
                    {j.location}
                  </span>
                ) : null}
                {j.work_arrangement ? <span>{t.workArrangement[j.work_arrangement]}</span> : null}
                {salary ? <bdi>{salary}</bdi> : null}
              </div>
              <p className="mt-auto text-xs text-muted-foreground">
                {j.applied_at ? `${t.jobs.fields.appliedAt}: ${formatDate(j.applied_at, locale)}` : t.status.saved}
              </p>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
