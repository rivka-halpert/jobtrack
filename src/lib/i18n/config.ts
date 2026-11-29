import he, { type Dictionary } from "./dictionaries/he";
import en from "./dictionaries/en";

export const LOCALES = ["he", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "he";
export const LOCALE_COOKIE = "jt_locale";

export const dictionaries: Record<Locale, Dictionary> = { he, en };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function getDir(locale: Locale): "rtl" | "ltr" {
  return locale === "he" ? "rtl" : "ltr";
}

export function intlLocale(locale: Locale): string {
  return locale === "he" ? "he-IL" : "en-US";
}

/** Replace `{name}` placeholders. Unknown placeholders are left as-is. */
export function interpolate(
  template: string,
  values: Record<string, string | number | null | undefined>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const v = values[key];
    return v === undefined || v === null ? match : String(v);
  });
}

export type { Dictionary };
