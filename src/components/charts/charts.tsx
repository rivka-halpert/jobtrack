"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "@/lib/i18n/client";
import { formatNumber } from "@/lib/i18n/format";

/**
 * Chart conventions (see .claude/skills + dataviz method):
 * - single-series charts use the brand primary; multi-series use the validated
 *   categorical order (slots 1-4) in a fixed order, never cycled;
 * - one y-axis only; recessive grid; thin bars with 4px rounded data-ends;
 * - every chart ships a hover tooltip and a data table (contrast relief + a11y);
 * - RTL: the category axis is reversed and the value axis moves to the right.
 */
export const SERIES = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100"] as const;
const PRIMARY = "var(--color-primary)";
const GRID = "var(--color-border)";
const INK = "var(--color-muted-foreground)";

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  const { locale } = useI18n();
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      {label ? <p className="mb-1 font-medium text-foreground">{label}</p> : null}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          <span>{p.name}</span>
          <span className="ms-auto font-medium text-foreground tabular-nums">{formatNumber(p.value, locale)}</span>
        </p>
      ))}
    </div>
  );
}

function DataTable({ rows, columns }: { rows: Record<string, string | number>[]; columns: { key: string; label: string }[] }) {
  const { t } = useI18n();
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t.analytics.chartTableCaption}</summary>
      <div className="mt-2 max-h-56 overflow-auto rounded-md border">
        <table className="w-full text-start">
          <thead className="bg-muted/60">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-2 py-1 text-start font-medium">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                {columns.map((c) => (
                  <td key={c.key} className="px-2 py-1 tabular-nums">
                    {r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Vertical bars over a category axis (time buckets). */
export function ColumnChart({
  data,
  valueLabel,
  height = 220,
}: {
  data: { label: string; value: number }[];
  valueLabel: string;
  height?: number;
}) {
  const { dir } = useI18n();
  const rtl = dir === "rtl";
  return (
    <div>
      <div style={{ height }} dir="ltr" role="img" aria-label={valueLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 3" />
            <XAxis dataKey="label" reversed={rtl} tick={{ fill: INK, fontSize: 11 }} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" />
            <YAxis orientation={rtl ? "right" : "left"} allowDecimals={false} width={32} tick={{ fill: INK, fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "var(--color-muted)" }} content={<TooltipBox />} />
            <Bar dataKey="value" name={valueLabel} fill={PRIMARY} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable rows={data} columns={[{ key: "label", label: "" }, { key: "value", label: valueLabel }]} />
    </div>
  );
}

/** Horizontal bars for ranked categories (status distribution, sources). Names are direct labels. */
export function RankedBars({ data, valueLabel }: { data: { label: string; value: number }[]; valueLabel: string }) {
  const { locale } = useI18n();
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <ul className="grid gap-2" aria-label={valueLabel}>
        {data.map((d) => (
          <li key={d.label} className="grid grid-cols-[minmax(6rem,9rem)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate text-muted-foreground" title={d.label}>
              {d.label}
            </span>
            <span className="h-2.5 rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${(d.value / max) * 100}%` }} />
            </span>
            <span className="min-w-6 text-end font-medium tabular-nums">{formatNumber(d.value, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Grouped bars for up to four series (monthly performance). Legend always present. */
export function GroupedColumns({
  data,
  series,
  height = 260,
}: {
  data: Record<string, string | number>[];
  series: { key: string; label: string }[];
  height?: number;
}) {
  const { dir } = useI18n();
  const rtl = dir === "rtl";
  return (
    <div>
      <div style={{ height }} dir="ltr" role="img" aria-label={series.map((s) => s.label).join(", ")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 3" />
            <XAxis dataKey="label" reversed={rtl} tick={{ fill: INK, fontSize: 11 }} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis orientation={rtl ? "right" : "left"} allowDecimals={false} width={32} tick={{ fill: INK, fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "var(--color-muted)" }} content={<TooltipBox />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, direction: dir }} />
            {series.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} fill={SERIES[i]} radius={[4, 4, 0, 0]} maxBarSize={18} stroke="var(--color-card)" strokeWidth={1} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable rows={data} columns={[{ key: "label", label: "" }, ...series]} />
    </div>
  );
}

/** A rate shown as a hero number with a meter (not a pie). */
export function RateTile({ label, value, detail }: { label: string; value: number | null; detail?: string }) {
  const { locale } = useI18n();
  const pct = value === null ? null : Math.round(value * 1000) / 10;
  return (
    <div className="grid gap-2 rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{pct === null ? "—" : `${formatNumber(pct, locale, 1)}%`}</p>
      <div className="h-1.5 rounded-full bg-muted" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? 0}>
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct ?? 0}%` }} />
      </div>
      {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  );
}
