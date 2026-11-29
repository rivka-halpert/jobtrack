---
name: rtl-ltr-i18n
description: Hebrew RTL / English LTR internationalization in JobTrack — dictionaries, locale cookie, html dir, logical CSS, bidi isolation of mixed text, locale-aware dates and numbers. Use whenever adding user-visible text or layout.
---
# Hebrew RTL and English LTR

## Purpose
Genuine RTL for Hebrew (default) and LTR for English, with correct mixed-direction text.

## When to use
Any user-visible string, layout, icon, date or number.

## Required workflow
1. Add the key to `src/lib/i18n/dictionaries/he.ts` first; `en.ts` is typed `Dictionary` so a missing English key fails `typecheck`.
2. Server Components: `const { t, locale } = await getI18n()`. Client Components: `const { t, locale } = useI18n()`.
3. The root layout sets `<html lang dir>` from the `jt_locale` cookie (default `he`); `LocaleSwitcher` updates it via a server action.
4. Dates/numbers: `formatDate`, `formatDateTime`, `formatNumber`, `formatPercent` from `src/lib/i18n/format.ts` (Intl with `he-IL` / `en-US`).
5. Mixed content (emails, URLs, phone numbers, salary ranges, English job titles in Hebrew UI): wrap in `<bdi>` or the `Ltr` component.

## Best practices
- Logical utilities only (`ms/me/ps/pe/start/end/text-start`). Directional icons: `rtl:rotate-180`.
- Never concatenate translated fragments; use interpolation `t("x", { name })`.
- Inputs for emails/URLs/phones get `dir="ltr"`; free-text fields get `dir="auto"`.
- Charts: Recharts does not mirror automatically — set `reversed` on the X axis and `orientation="right"` on the Y axis in RTL.

## Common mistakes
- `text-left`, `ml-2`, `left-0` → broken in RTL.
- Punctuation jumping to the wrong side because an LTR run ends a Hebrew sentence (use `<bdi>`).
- Formatting dates with `toLocaleDateString()` without an explicit locale.

## Validation checklist
- [ ] `grep -rnE "\b(ml|mr|pl|pr)-[0-9]|\b(left|right)-[0-9]|text-(left|right)" src` returns nothing
- [ ] `src/lib/i18n/*.test.ts(x)` pass (dir attribute + dictionary parity)
- [ ] Screens checked visually in both languages
