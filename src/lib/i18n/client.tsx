"use client";

import { createContext, use, type ReactNode } from "react";
import { dictionaries, getDir, type Dictionary, type Locale } from "./config";

interface I18nValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Dictionary;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <I18nContext value={{ locale, dir: getDir(locale), t: dictionaries[locale] }}>
      {children}
    </I18nContext>
  );
}

export function useI18n(): I18nValue {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
