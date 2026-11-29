import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, dictionaries, getDir, resolveLocale } from "./config";

/** Locale + dictionary for the current request (memoised per request). */
export const getI18n = cache(async () => {
  const store = await cookies();
  const locale = resolveLocale(store.get(LOCALE_COOKIE)?.value);
  return { locale, dir: getDir(locale), t: dictionaries[locale] };
});
