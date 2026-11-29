import { intlLocale, type Locale } from "./config";

const DEFAULT_TZ = "Asia/Jerusalem";

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  // Plain dates (YYYY-MM-DD) are calendar dates: render them in UTC so they never shift a day.
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isPlainDate(value: unknown): boolean {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function formatDate(
  value: string | Date | null | undefined,
  locale: Locale,
  timeZone = DEFAULT_TZ,
): string {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: isPlainDate(value) ? "UTC" : timeZone,
  }).format(d);
}

export function formatDateTime(
  value: string | Date | null | undefined,
  locale: Locale,
  timeZone = DEFAULT_TZ,
): string {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(d);
}

export function formatRelative(
  value: string | Date,
  locale: Locale,
  now: Date = new Date(),
): string {
  const d = toDate(value);
  if (!d) return "";
  const diffMs = d.getTime() - now.getTime();
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  const minutes = Math.round(diffMs / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  const days = Math.round(hours / 24);
  return rtf.format(days, "day");
}

export function formatNumber(value: number, locale: Locale, maxFractionDigits = 0): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatPercent(value: number | null, locale: Locale): string {
  if (value === null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatMoney(
  value: number | null,
  currency: string,
  locale: Locale,
): string {
  if (value === null) return "";
  try {
    return new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${formatNumber(value, locale)} ${currency}`;
  }
}

export function formatBytes(bytes: number, locale: Locale): string {
  if (bytes < 1024) return `${formatNumber(bytes, locale)} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, locale, 1)} KB`;
  return `${formatNumber(bytes / (1024 * 1024), locale, 1)} MB`;
}
