import { formatMoney } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";

/** "₪20,000–₪25,000" style label; null when no salary is set. Safe on server and client. */
export function salaryLabel(
  j: { salary_min: number | null; salary_max: number | null; salary_currency: string },
  locale: Locale,
): string | null {
  if (j.salary_min === null && j.salary_max === null) return null;
  if (j.salary_min !== null && j.salary_max !== null && j.salary_min !== j.salary_max) {
    return `${formatMoney(j.salary_min, j.salary_currency, locale)}–${formatMoney(j.salary_max, j.salary_currency, locale)}`;
  }
  return formatMoney(j.salary_min ?? j.salary_max, j.salary_currency, locale);
}
