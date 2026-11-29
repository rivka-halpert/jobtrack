import { z } from "zod";

/**
 * Zod messages are dictionary keys under `validation.*`, optionally with a
 * parameter after a colon (e.g. "tooLong:200"). See `translateFieldError`.
 */
export const emptyToNull = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? null : v;

export const requiredText = (max: number) =>
  z.string({ error: "required" }).trim().min(1, "required").max(max, `tooLong:${max}`);

export const optionalText = (max: number) =>
  z.preprocess(
    emptyToNull,
    z.string().trim().max(max, `tooLong:${max}`).nullable().optional(),
  ).transform((v) => v ?? null);

export const optionalEmail = z
  .preprocess(emptyToNull, z.email("invalidEmail").max(254, "tooLong:254").nullable().optional())
  .transform((v) => v ?? null);

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export const httpUrl = z
  .string()
  .trim()
  .max(2000, "tooLong:2000")
  .refine(isHttpUrl, "invalidUrl");

export const optionalUrl = z
  .preprocess(emptyToNull, httpUrl.nullable().optional())
  .transform((v) => v ?? null);

/** Accepts "https://…" or bare "example.com" (prefixes https://). */
export const optionalWebsite = z
  .preprocess((v) => {
    const s = emptyToNull(v);
    if (typeof s !== "string") return s;
    const t = s.trim();
    return /^https?:\/\//i.test(t) ? t : `https://${t}`;
  }, httpUrl.nullable().optional())
  .transform((v) => v ?? null);

export const optionalDate = z
  .preprocess(emptyToNull, z.iso.date("invalidDate").nullable().optional())
  .transform((v) => v ?? null);

/** datetime-local input value ("2026-12-01T10:30") or full ISO string → ISO string. */
export const dateTimeLocal = z
  .string({ error: "required" })
  .trim()
  .min(1, "required")
  .refine((v) => !Number.isNaN(new Date(v).getTime()), "invalidDate");

export const optionalDateTime = z
  .preprocess(emptyToNull, dateTimeLocal.nullable().optional())
  .transform((v) => v ?? null);

export const optionalNumber = (min = 0, max = 1e9) =>
  z
    .preprocess(
      (v) => {
        const s = emptyToNull(v);
        if (s === null || s === undefined) return null;
        const n = typeof s === "number" ? s : Number(String(s).replace(/[,\s]/g, ""));
        return n;
      },
      z.number("invalidNumber").min(min, "invalidNumber").max(max, "invalidNumber").nullable(),
    );

export const uuid = z.uuid("required");
export const optionalUuid = z
  .preprocess(emptyToNull, z.uuid().nullable().optional())
  .transform((v) => v ?? null);

export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export function formToObject(formData: FormData): Record<string, FormDataEntryValue | FormDataEntryValue[]> {
  const out: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("$ACTION")) continue;
    if (key.endsWith("[]")) {
      const k = key.slice(0, -2);
      const existing = out[k];
      out[k] = Array.isArray(existing) ? [...existing, value] : [value];
    } else {
      out[key] = value;
    }
  }
  return out;
}
