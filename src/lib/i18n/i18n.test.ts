import { describe, expect, it } from "vitest";
import he from "./dictionaries/he";
import en from "./dictionaries/en";
import { getDir, interpolate, intlLocale, resolveLocale } from "./config";
import { translateActionError, translateFieldError } from "./errors";
import { formatDate, formatPercent } from "./format";

function keyPaths(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
}

describe("dictionaries", () => {
  it("Hebrew and English have exactly the same keys", () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(he).sort());
  });

  it("have no empty strings", () => {
    const empties = (d: unknown) =>
      keyPaths(d).filter((p) => {
        const v = p.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], d);
        return typeof v === "string" && v.trim() === "";
      });
    expect(empties(he)).toEqual([]);
    expect(empties(en)).toEqual([]);
  });

  it("keep the same placeholders in both languages", () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
    for (const path of keyPaths(he)) {
      const get = (d: unknown) => path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], d);
      const hv = get(he);
      const ev = get(en);
      if (typeof hv === "string" && typeof ev === "string") {
        expect(placeholders(ev), path).toBe(placeholders(hv));
      }
    }
  });
});

describe("locale helpers", () => {
  it("Hebrew is RTL and the default", () => {
    expect(getDir("he")).toBe("rtl");
    expect(getDir("en")).toBe("ltr");
    expect(resolveLocale(undefined)).toBe("he");
    expect(resolveLocale("fr")).toBe("he");
    expect(resolveLocale("en")).toBe("en");
    expect(intlLocale("he")).toBe("he-IL");
  });

  it("interpolates placeholders and keeps unknown ones", () => {
    expect(interpolate("{a} ו-{b}", { a: 1, b: "שתיים" })).toBe("1 ו-שתיים");
    expect(interpolate("{missing}", {})).toBe("{missing}");
  });

  it("translates validation keys with parameters", () => {
    expect(translateFieldError(he, "tooLong:200")).toBe("ארוך מדי (מקסימום 200 תווים)");
    expect(translateFieldError(en, "required")).toBe("Required");
    expect(translateFieldError(en, "no_such_key")).toBe(en.common.errorValidation);
  });

  it("translates action errors with feature overrides", () => {
    expect(translateActionError(en, "rate_limited")).toBe(en.common.errorRateLimited);
    expect(translateActionError(en, "x", { x: "custom" })).toBe("custom");
    expect(translateActionError(he, "weird")).toBe(he.common.errorGeneric);
  });
});

describe("formatting", () => {
  it("formats plain dates without timezone shift", () => {
    expect(formatDate("2026-01-31", "en")).toBe("Jan 31, 2026");
    expect(formatDate("2026-01-31", "he")).toContain("2026");
    expect(formatDate(null, "he")).toBe("");
  });

  it("formats percentages and null", () => {
    expect(formatPercent(0.5, "en")).toBe("50%");
    expect(formatPercent(null, "en")).toBe("—");
  });
});
